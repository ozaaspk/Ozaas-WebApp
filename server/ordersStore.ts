import fs from 'node:fs';
import path from 'node:path';
import type { CODOrder, OrderItem, OrderStatus } from '../src/types/store.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const ORDERS_FILE_PATH = path.join(DATA_DIR, 'orders.json');

export interface PersistedOrderRecord extends CODOrder {
  source?: 'guest' | 'google';
  userId?: string;
  updatedAt?: string;
}

const VALID_STATUSES = new Set<OrderStatus>([
  'Pending',
  'Out for Delivery - Ozaas Rider',
  'Delivered',
]);

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function readStoredOrders(): PersistedOrderRecord[] {
  ensureDataDir();
  try {
    if (!fs.existsSync(ORDERS_FILE_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(ORDERS_FILE_PATH, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    return parsed as PersistedOrderRecord[];
  } catch {
    return [];
  }
}

function writeStoredOrders(orders: PersistedOrderRecord[]) {
  ensureDataDir();
  const bounded = orders.slice(0, 1500);
  const tmpPath = `${ORDERS_FILE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(bounded, null, 2), 'utf8');
  fs.renameSync(tmpPath, ORDERS_FILE_PATH);
}

export function saveServerOrder(input: {
  id?: unknown;
  customerName?: unknown;
  mobileNumber?: unknown;
  karachiArea?: unknown;
  distanceKm?: unknown;
  streetAddress?: unknown;
  notes?: unknown;
  items?: unknown;
  subtotalPkr?: unknown;
  deliveryFeePkr?: unknown;
  totalPkr?: unknown;
  source?: unknown;
  userId?: unknown;
  createdAt?: unknown;
}): { order?: PersistedOrderRecord; error?: string } {
  const customerName = sanitizeText(input.customerName, 120);
  const mobileNumber = sanitizeText(input.mobileNumber, 32);
  const karachiArea = sanitizeText(input.karachiArea, 140);
  const streetAddress = sanitizeText(input.streetAddress, 350);
  const notes = sanitizeText(input.notes, 300);

  if (!customerName || !mobileNumber || normalizeDigits(mobileNumber).length < 7 || !streetAddress) {
    return { error: 'Valid customer name, mobile number, and street address are required.' };
  }

  const rawItems = Array.isArray(input.items) ? input.items.slice(0, 30) : [];
  if (rawItems.length === 0) {
    return { error: 'Order must contain at least one item.' };
  }

  const items: OrderItem[] = [];
  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;
    const productId = sanitizeText(rec.productId, 128) || 'item';
    const title = sanitizeText(rec.title, 200) || 'OZAAS Kitchenware';
    const pricePkr = Math.max(1, Math.min(1000000, Math.round(Number(rec.pricePkr) || 0)));
    const quantity = Math.max(1, Math.min(100, Math.round(Number(rec.quantity) || 1)));
    const image = sanitizeText(rec.image, 500) || '/assets/thermex/tc001_ss_steel.jpg';
    items.push({ productId, title, pricePkr, quantity, image });
  }

  if (items.length === 0) {
    return { error: 'Order items could not be verified.' };
  }

  const subtotalNum = Number(input.subtotalPkr);
  const deliveryNum = Number(input.deliveryFeePkr);
  const subtotalPkr =
    Number.isFinite(subtotalNum) && subtotalNum > 0
      ? Math.round(subtotalNum)
      : items.reduce((sum, i) => sum + i.pricePkr * i.quantity, 0);
  const deliveryFeePkr =
    Number.isFinite(deliveryNum) && deliveryNum >= 0 ? Math.round(deliveryNum) : 0;
  const totalPkr = subtotalPkr + deliveryFeePkr;

  const rawId = sanitizeText(input.id, 64).replace(/[^a-zA-Z0-9_-]/g, '');
  const id =
    rawId.length >= 3
      ? rawId
      : `OZ-${Math.floor(2042 + Math.random() * 7950)}`;

  const nowIso = new Date().toISOString();
  const createdAt =
    typeof input.createdAt === 'string' && input.createdAt.length <= 48
      ? input.createdAt
      : nowIso;

  const source = input.source === 'google' ? 'google' : 'guest';
  const userId =
    typeof input.userId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(input.userId)
      ? input.userId
      : undefined;

  const distanceKmNum = Number(input.distanceKm);

  const record: PersistedOrderRecord = {
    id,
    customerName,
    mobileNumber,
    karachiArea: karachiArea || 'Pakistan COD',
    ...(Number.isFinite(distanceKmNum) && distanceKmNum >= 0
      ? { distanceKm: Number(distanceKmNum.toFixed(1)) }
      : {}),
    streetAddress,
    ...(notes ? { notes } : {}),
    items,
    subtotalPkr,
    deliveryFeePkr,
    totalPkr,
    status: 'Pending',
    source,
    ...(userId ? { userId } : {}),
    createdAt,
    updatedAt: nowIso,
  };

  const existing = readStoredOrders();
  const filtered = existing.filter((o) => o.id !== record.id);
  writeStoredOrders([record, ...filtered]);
  return { order: record };
}

export function findOrderForTracking(
  orderIdRaw: string,
  phoneLast4Raw: string
): { order?: PersistedOrderRecord; error?: string } {
  const cleanId = orderIdRaw.replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase();
  const last4 = normalizeDigits(phoneLast4Raw).slice(-4);

  if (cleanId.length < 3) {
    return { error: 'Enter a valid Order ID (e.g. OZ-2045).' };
  }
  if (last4.length !== 4) {
    return { error: 'Enter the last 4 digits of the phone number used at checkout.' };
  }

  const orders = readStoredOrders();
  const matched = orders.find(
    (o) => o.id.toUpperCase() === cleanId
  );
  if (!matched) {
    return { error: 'No order found with that Order ID. Please double-check your receipt or contact us on WhatsApp.' };
  }

  const storedDigits = normalizeDigits(matched.mobileNumber);
  if (storedDigits.slice(-4) !== last4) {
    return { error: 'The last 4 digits of the mobile number do not match this order.' };
  }

  return { order: matched };
}

export function updateServerOrderStatus(
  orderIdRaw: string,
  status: OrderStatus
): PersistedOrderRecord | null {
  if (!VALID_STATUSES.has(status)) return null;
  const cleanId = orderIdRaw.replace(/[^a-zA-Z0-9_-]/g, '');
  const existing = readStoredOrders();
  let updatedRecord: PersistedOrderRecord | null = null;
  const next = existing.map((order) => {
    if (order.id === cleanId) {
      updatedRecord = {
        ...order,
        status,
        updatedAt: new Date().toISOString(),
      };
      return updatedRecord;
    }
    return order;
  });
  if (updatedRecord) {
    writeStoredOrders(next);
  }
  return updatedRecord;
}
