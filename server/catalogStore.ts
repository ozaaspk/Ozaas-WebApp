import fs from 'node:fs';
import path from 'node:path';
import type { ProductCategory, StockStatus } from '../src/types/store.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const CATALOG_FILE_PATH = path.join(DATA_DIR, 'catalog-overrides.json');

export interface CatalogOverrideRecord {
  id: string;
  deleted?: boolean;
  isCustom?: boolean;
  title?: string;
  category?: ProductCategory;
  pricePkr?: number;
  comparePricePkr?: number | null;
  stockStatus?: StockStatus;
  capacityOrSpec?: string;
  description?: string;
  image?: string;
  createdAt?: string;
  updatedAt: string;
}

const VALID_CATEGORIES = new Set<ProductCategory>([
  'Water Coolers',
  'Insulated Hotpots',
  'Vacuum Flasks',
  'Giftsets',
]);

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function readCatalogOverrides(): Record<string, CatalogOverrideRecord> {
  ensureDataDir();
  try {
    if (!fs.existsSync(CATALOG_FILE_PATH)) return {};
    const parsed = JSON.parse(fs.readFileSync(CATALOG_FILE_PATH, 'utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, CatalogOverrideRecord>;
    }
  } catch {
    // Ignore malformed file
  }
  return {};
}

function writeCatalogOverrides(map: Record<string, CatalogOverrideRecord>) {
  ensureDataDir();
  const tmpPath = `${CATALOG_FILE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(map, null, 2), 'utf8');
  fs.renameSync(tmpPath, CATALOG_FILE_PATH);
}

export function upsertCatalogOverride(
  productIdRaw: string,
  input: Record<string, unknown>
): CatalogOverrideRecord | null {
  const id = productIdRaw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!id) return null;

  const map = readCatalogOverrides();
  const prev = map[id];
  const nowIso = new Date().toISOString();

  const record: CatalogOverrideRecord = {
    ...(prev || {}),
    id,
    updatedAt: nowIso,
  };

  if (typeof input.deleted === 'boolean') record.deleted = input.deleted;
  if (typeof input.isCustom === 'boolean') record.isCustom = input.isCustom;
  if (typeof input.title === 'string') {
    const clean = sanitizeText(input.title, 200);
    if (clean) record.title = clean;
  }
  if (
    typeof input.category === 'string' &&
    VALID_CATEGORIES.has(input.category as ProductCategory)
  ) {
    record.category = input.category as ProductCategory;
  }
  if (typeof input.pricePkr === 'number' && Number.isFinite(input.pricePkr) && input.pricePkr > 0) {
    record.pricePkr = Math.round(input.pricePkr);
  }
  if (input.comparePricePkr === null) {
    record.comparePricePkr = null;
  } else if (
    typeof input.comparePricePkr === 'number' &&
    Number.isFinite(input.comparePricePkr) &&
    input.comparePricePkr > 0
  ) {
    record.comparePricePkr = Math.round(input.comparePricePkr);
  }
  if (input.stockStatus === 'In Stock' || input.stockStatus === 'Out of Stock') {
    record.stockStatus = input.stockStatus;
  }
  if (typeof input.capacityOrSpec === 'string') {
    record.capacityOrSpec = sanitizeText(input.capacityOrSpec, 160);
  }
  if (typeof input.description === 'string') {
    record.description = sanitizeText(input.description, 1000);
  }
  if (typeof input.image === 'string') {
    const img = input.image.trim().slice(0, 500);
    if (
      img.startsWith('/') ||
      img.startsWith('https://') ||
      img.startsWith('data:image/')
    ) {
      record.image = img;
    }
  }
  if (typeof input.createdAt === 'string' && input.createdAt.length <= 48) {
    record.createdAt = input.createdAt;
  }

  map[id] = record;
  writeCatalogOverrides(map);
  return record;
}

export function markCatalogDeleted(productIdRaw: string): void {
  const id = productIdRaw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!id) return;
  const map = readCatalogOverrides();
  if (map[id]?.isCustom || id.startsWith('item-')) {
    delete map[id];
  } else {
    map[id] = {
      ...(map[id] || { id }),
      id,
      deleted: true,
      updatedAt: new Date().toISOString(),
    };
  }
  writeCatalogOverrides(map);
}

export function resetAllCatalogOverrides(): void {
  writeCatalogOverrides({});
}
