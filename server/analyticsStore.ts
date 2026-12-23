import fs from 'node:fs';
import path from 'node:path';

export type AnalyticsEventType =
  | 'visit'
  | 'page_view'
  | 'impression'
  | 'click'
  | 'view_content'
  | 'search'
  | 'add_to_cart'
  | 'initiate_checkout'
  | 'order'
  | 'whatsapp_lead';

export type AnalyticsRange = '24h' | '7d' | '30d' | 'all';

export interface StoredAnalyticsEvent {
  id: string;
  ts: number;
  day: string; // YYYY-MM-DD
  type: AnalyticsEventType;
  visitorId: string;
  sessionId: string;
  path?: string;
  productId?: string;
  productTitle?: string;
  category?: string;
  target?: string;
  device: 'Mobile' | 'Desktop' | 'Tablet';
  source: string;
  valuePkr?: number;
}

interface AnalyticsStorageShape {
  events: StoredAnalyticsEvent[];
}

export interface AnalyticsConfigShape {
  gaMeasurementId: string;
  metaPixelId: string;
  metaDomainVerification: string;
  metaCapiAccessToken?: string;
  metaTestEventCode?: string;
  updatedAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const EVENTS_FILE = path.join(DATA_DIR, 'analytics-events.json');
const CONFIG_FILE = path.join(DATA_DIR, 'analytics-config.json');
const MAX_STORED_EVENTS = 8000;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readEnvDefaultMeasurementId(): string {
  const fromEnv = process.env.GA_MEASUREMENT_ID?.trim();
  if (fromEnv && /^G-[A-Z0-9]+$/i.test(fromEnv)) return fromEnv.toUpperCase();
  try {
    const fbCfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(fbCfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(fbCfgPath, 'utf8')) as {
        measurementId?: string;
      };
      const mid = parsed.measurementId?.trim();
      if (mid && /^G-[A-Z0-9]+$/i.test(mid)) return mid.toUpperCase();
    }
  } catch {
    // Ignore
  }
  return '';
}

function readEnvDefaultMetaPixelId(): string {
  const fromEnv = process.env.META_PIXEL_ID?.trim();
  return fromEnv ? extractMetaPixelId(fromEnv) : '';
}

export function extractGa4MeasurementId(raw: string): string {
  if (typeof raw !== 'string') return '';
  const match = raw.toUpperCase().match(/\b(G-[A-Z0-9]{6,16})\b/);
  return match ? match[1] : '';
}

export function extractMetaPixelId(raw: string): string {
  if (typeof raw !== 'string') return '';
  const initMatch = raw.match(/fbq\s*\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/i);
  if (initMatch) return initMatch[1];
  const urlMatch = raw.match(/[?&]id=(\d{10,20})\b/i);
  if (urlMatch) return urlMatch[1];
  const numMatch = raw.match(/\b(\d{12,18})\b/);
  return numMatch ? numMatch[1] : '';
}

export function extractMetaDomainVerification(raw: string): string {
  if (typeof raw !== 'string') return '';
  const metaMatch = raw.match(/content\s*=\s*["']([a-zA-Z0-9_-]{8,80})["']/i);
  if (metaMatch) return metaMatch[1];
  const trimmed = raw.trim();
  return /^[a-zA-Z0-9_-]{8,80}$/.test(trimmed) ? trimmed : '';
}

let inMemoryConfigCache: AnalyticsConfigShape | null = null;

export function readAnalyticsConfig(): AnalyticsConfigShape {
  ensureDataDir();
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) as Partial<AnalyticsConfigShape>;
      const resolvedGaId =
        typeof parsed.gaMeasurementId === 'string'
          ? extractGa4MeasurementId(parsed.gaMeasurementId)
          : readEnvDefaultMeasurementId();
      const resolvedMetaPixel =
        typeof parsed.metaPixelId === 'string'
          ? extractMetaPixelId(parsed.metaPixelId)
          : readEnvDefaultMetaPixelId();
      const resolvedDomainVerif =
        typeof parsed.metaDomainVerification === 'string'
          ? extractMetaDomainVerification(parsed.metaDomainVerification)
          : '';

      inMemoryConfigCache = {
        gaMeasurementId: resolvedGaId,
        metaPixelId: resolvedMetaPixel,
        metaDomainVerification: resolvedDomainVerif,
        metaCapiAccessToken:
          typeof parsed.metaCapiAccessToken === 'string'
            ? parsed.metaCapiAccessToken.trim()
            : process.env.META_CAPI_ACCESS_TOKEN?.trim() || '',
        metaTestEventCode:
          typeof parsed.metaTestEventCode === 'string'
            ? parsed.metaTestEventCode.trim().slice(0, 40)
            : '',
        updatedAt:
          typeof parsed.updatedAt === 'string'
            ? parsed.updatedAt
            : new Date().toISOString(),
      };
      return inMemoryConfigCache;
    }
  } catch {
    // Fallback
  }
  if (inMemoryConfigCache) {
    return inMemoryConfigCache;
  }
  const initial: AnalyticsConfigShape = {
    gaMeasurementId: readEnvDefaultMeasurementId(),
    metaPixelId: readEnvDefaultMetaPixelId(),
    metaDomainVerification: '',
    metaCapiAccessToken: process.env.META_CAPI_ACCESS_TOKEN?.trim() || '',
    metaTestEventCode: '',
    updatedAt: new Date().toISOString(),
  };
  return initial;
}

function persistAnalyticsConfigFile(next: AnalyticsConfigShape): AnalyticsConfigShape {
  ensureDataDir();
  inMemoryConfigCache = next;
  const tmp = `${CONFIG_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmp, CONFIG_FILE);
  return next;
}

export function writeAnalyticsConfig(
  gaMeasurementId: string
): AnalyticsConfigShape {
  const existing = readAnalyticsConfig();
  const cleanId = gaMeasurementId.trim()
    ? extractGa4MeasurementId(gaMeasurementId)
    : '';
  return persistAnalyticsConfigFile({
    ...existing,
    gaMeasurementId: cleanId,
    updatedAt: new Date().toISOString(),
  });
}

export function writeMetaAdsConfig(update: {
  metaPixelId?: string;
  metaDomainVerification?: string;
  metaCapiAccessToken?: string | null;
  metaTestEventCode?: string;
}): AnalyticsConfigShape {
  const existing = readAnalyticsConfig();
  const nextPixelId =
    update.metaPixelId !== undefined
      ? update.metaPixelId.trim()
        ? extractMetaPixelId(update.metaPixelId)
        : ''
      : existing.metaPixelId;

  const nextDomainVerification =
    update.metaDomainVerification !== undefined
      ? update.metaDomainVerification.trim()
        ? extractMetaDomainVerification(update.metaDomainVerification)
        : ''
      : existing.metaDomainVerification;

  let nextCapiToken = existing.metaCapiAccessToken || '';
  if (update.metaCapiAccessToken === null) {
    nextCapiToken = '';
  } else if (
    typeof update.metaCapiAccessToken === 'string' &&
    update.metaCapiAccessToken.trim()
  ) {
    nextCapiToken = update.metaCapiAccessToken.trim().slice(0, 512);
  }

  const nextTestCode =
    update.metaTestEventCode !== undefined
      ? update.metaTestEventCode.trim().slice(0, 40)
      : existing.metaTestEventCode || '';

  return persistAnalyticsConfigFile({
    ...existing,
    metaPixelId: nextPixelId,
    metaDomainVerification: nextDomainVerification,
    metaCapiAccessToken: nextCapiToken,
    metaTestEventCode: nextTestCode,
    updatedAt: new Date().toISOString(),
  });
}

let inMemoryCache: AnalyticsStorageShape | null = null;

function readEventsStore(): AnalyticsStorageShape {
  if (inMemoryCache) return inMemoryCache;
  ensureDataDir();
  try {
    if (fs.existsSync(EVENTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(EVENTS_FILE, 'utf8')) as {
        events?: StoredAnalyticsEvent[];
      };
      if (Array.isArray(parsed.events)) {
        inMemoryCache = { events: parsed.events.slice(-MAX_STORED_EVENTS) };
        return inMemoryCache;
      }
    }
  } catch {
    // Start fresh if unreadable
  }
  inMemoryCache = { events: [] };
  return inMemoryCache;
}

let flushTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    if (!inMemoryCache) return;
    try {
      ensureDataDir();
      const tmp = `${EVENTS_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(inMemoryCache), 'utf8');
      fs.renameSync(tmp, EVENTS_FILE);
    } catch (err) {
      console.error('Failed to persist analytics events:', err);
    }
  }, 1500);
}

const VALID_TYPES = new Set<AnalyticsEventType>([
  'visit',
  'page_view',
  'impression',
  'click',
  'view_content',
  'search',
  'add_to_cart',
  'initiate_checkout',
  'order',
  'whatsapp_lead',
]);

function clampStr(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
}

export function recordAnalyticsEvents(rawItems: unknown[]): number {
  const store = readEventsStore();
  let added = 0;
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);

  for (const raw of rawItems.slice(0, 40)) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const type = item.type as AnalyticsEventType;
    if (!VALID_TYPES.has(type)) continue;

    const visitorId = clampStr(item.visitorId, 64) || 'anon';
    const sessionId = clampStr(item.sessionId, 64) || 'sess';
    const deviceRaw = clampStr(item.device, 16);
    const device: 'Mobile' | 'Desktop' | 'Tablet' =
      deviceRaw === 'Mobile' || deviceRaw === 'Tablet' ? deviceRaw : 'Desktop';
    const source = clampStr(item.source, 40) || 'Direct';

    const event: StoredAnalyticsEvent = {
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      ts: now,
      day: today,
      type,
      visitorId,
      sessionId,
      path: clampStr(item.path, 120),
      productId: clampStr(item.productId, 80),
      productTitle: clampStr(item.productTitle, 140),
      category: clampStr(item.category, 80),
      target: clampStr(item.target, 60),
      device,
      source,
      valuePkr:
        typeof item.valuePkr === 'number' && Number.isFinite(item.valuePkr)
          ? Math.max(0, Math.round(item.valuePkr))
          : undefined,
    };

    store.events.push(event);
    added += 1;
  }

  if (store.events.length > MAX_STORED_EVENTS) {
    store.events = store.events.slice(-MAX_STORED_EVENTS);
  }

  if (added > 0) {
    scheduleFlush();
  }
  return added;
}

export function buildAnalyticsReport(range: AnalyticsRange) {
  const store = readEventsStore();
  const cfg = readAnalyticsConfig();
  const now = Date.now();

  let cutoff = 0;
  if (range === '24h') cutoff = now - 24 * 60 * 60 * 1000;
  else if (range === '7d') cutoff = now - 7 * 24 * 60 * 60 * 1000;
  else if (range === '30d') cutoff = now - 30 * 24 * 60 * 60 * 1000;

  const events = cutoff
    ? store.events.filter((e) => e.ts >= cutoff)
    : store.events;

  const uniqueVisitors = new Set<string>();
  const uniqueSessions = new Set<string>();
  let explicitVisits = 0;
  let pageViews = 0;
  let impressions = 0;
  let clicks = 0;
  let addToCarts = 0;
  let orders = 0;
  let orderRevenuePkr = 0;

  const dailyMap = new Map<
    string,
    {
      date: string;
      visits: number;
      pageViews: number;
      impressions: number;
      clicks: number;
      addToCarts: number;
      orders: number;
    }
  >();

  const pageMap = new Map<string, number>();
  const sourceSessions = new Map<string, Set<string>>();
  const deviceSessions = {
    Mobile: new Set<string>(),
    Desktop: new Set<string>(),
    Tablet: new Set<string>(),
  };
  const clickTargetMap = new Map<string, number>();
  const productMap = new Map<
    string,
    {
      productId: string;
      title: string;
      impressions: number;
      clicks: number;
      addToCarts: number;
    }
  >();

  for (const ev of events) {
    uniqueVisitors.add(ev.visitorId);
    uniqueSessions.add(ev.sessionId);

    if (!sourceSessions.has(ev.source)) {
      sourceSessions.set(ev.source, new Set());
    }
    sourceSessions.get(ev.source)!.add(ev.sessionId);
    deviceSessions[ev.device].add(ev.sessionId);

    let dayBucket = dailyMap.get(ev.day);
    if (!dayBucket) {
      dayBucket = {
        date: ev.day,
        visits: 0,
        pageViews: 0,
        impressions: 0,
        clicks: 0,
        addToCarts: 0,
        orders: 0,
      };
      dailyMap.set(ev.day, dayBucket);
    }

    if (ev.type === 'visit') {
      explicitVisits += 1;
      dayBucket.visits += 1;
    } else if (ev.type === 'page_view') {
      pageViews += 1;
      dayBucket.pageViews += 1;
      const p = ev.path || '/';
      pageMap.set(p, (pageMap.get(p) || 0) + 1);
    } else if (ev.type === 'impression') {
      impressions += 1;
      dayBucket.impressions += 1;
      if (ev.productId) {
        const cur = productMap.get(ev.productId) || {
          productId: ev.productId,
          title: ev.productTitle || ev.productId,
          impressions: 0,
          clicks: 0,
          addToCarts: 0,
        };
        cur.impressions += 1;
        if (ev.productTitle) cur.title = ev.productTitle;
        productMap.set(ev.productId, cur);
      }
    } else if (ev.type === 'click') {
      clicks += 1;
      dayBucket.clicks += 1;
      const t = ev.target || 'other';
      clickTargetMap.set(t, (clickTargetMap.get(t) || 0) + 1);
      if (ev.productId) {
        const cur = productMap.get(ev.productId) || {
          productId: ev.productId,
          title: ev.productTitle || ev.productId,
          impressions: 0,
          clicks: 0,
          addToCarts: 0,
        };
        cur.clicks += 1;
        if (ev.productTitle) cur.title = ev.productTitle;
        productMap.set(ev.productId, cur);
      }
    } else if (ev.type === 'add_to_cart') {
      addToCarts += 1;
      dayBucket.addToCarts += 1;
      if (ev.productId) {
        const cur = productMap.get(ev.productId) || {
          productId: ev.productId,
          title: ev.productTitle || ev.productId,
          impressions: 0,
          clicks: 0,
          addToCarts: 0,
        };
        cur.addToCarts += 1;
        if (ev.productTitle) cur.title = ev.productTitle;
        productMap.set(ev.productId, cur);
      }
    } else if (ev.type === 'order') {
      orders += 1;
      dayBucket.orders += 1;
      orderRevenuePkr += ev.valuePkr || 0;
    }
  }

  const visits = Math.max(explicitVisits, uniqueSessions.size);
  const ctrPercent =
    impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(1)) : 0;
  const conversionRatePercent =
    visits > 0 ? Number(((orders / visits) * 100).toFixed(1)) : 0;

  const daily = Array.from(dailyMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const topPages = Array.from(pageMap.entries())
    .map(([pagePath, views]) => ({ path: pagePath, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  const topProducts = Array.from(productMap.values())
    .map((item) => ({
      ...item,
      ctrPercent:
        item.impressions > 0
          ? Number(((item.clicks / item.impressions) * 100).toFixed(1))
          : 0,
    }))
    .sort(
      (a, b) =>
        b.clicks * 3 + b.addToCarts * 5 + b.impressions -
        (a.clicks * 3 + a.addToCarts * 5 + a.impressions)
    )
    .slice(0, 12);

  const sources = Array.from(sourceSessions.entries())
    .map(([source, sessions]) => ({ source, visits: sessions.size }))
    .sort((a, b) => b.visits - a.visits);

  const clickTargets = Array.from(clickTargetMap.entries())
    .map(([target, count]) => ({ target, count }))
    .sort((a, b) => b.count - a.count);

  const recentActivity = events
    .slice(-18)
    .reverse()
    .map((e) => ({
      id: e.id,
      ts: e.ts,
      type: e.type,
      detail: e.productTitle || e.target || e.path || 'Storefront',
      device: e.device,
      source: e.source,
    }));

  return {
    range,
    gaMeasurementId: cfg.gaMeasurementId,
    metaPixelId: cfg.metaPixelId,
    metaDomainVerification: cfg.metaDomainVerification,
    hasMetaCapiToken: Boolean(cfg.metaCapiAccessToken),
    metaTestEventCode: cfg.metaTestEventCode || '',
    totals: {
      visits,
      uniqueVisitors: uniqueVisitors.size,
      pageViews,
      impressions,
      clicks,
      ctrPercent,
      addToCarts,
      orders,
      orderRevenuePkr,
      conversionRatePercent,
    },
    daily,
    topPages,
    topProducts,
    devices: {
      Mobile: deviceSessions.Mobile.size,
      Desktop: deviceSessions.Desktop.size,
      Tablet: deviceSessions.Tablet.size,
    },
    sources,
    clickTargets,
    recentActivity,
  };
}
