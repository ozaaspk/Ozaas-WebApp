import { CartItem, CODOrder, Product } from '../types/store';

export type AnalyticsEventPayload = {
  type:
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
  eventId?: string;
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
  searchQuery?: string;
  orderId?: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[][];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
  }
}

const VISITOR_KEY = 'ozaas_analytics_vid_v1';
const SESSION_KEY = 'ozaas_analytics_sid_v1';
const SESSION_STARTED_KEY = 'ozaas_analytics_visit_logged_v1';
const GA4_STORAGE_KEY = 'ozaas_ga4_measurement_id_v1';
const META_PIXEL_STORAGE_KEY = 'ozaas_meta_pixel_id_v1';
const META_DOMAIN_STORAGE_KEY = 'ozaas_meta_domain_verif_v1';
const impressedProductsThisSession = new Set<string>();
const impressedHeroSlidesThisSession = new Set<string>();
let loadedGaId = '';
let loadedMetaPixelId = '';

function createEventId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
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

export function getSavedLocalGa4Id(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(GA4_STORAGE_KEY) || '';
    return extractGa4MeasurementId(raw);
  } catch {
    return '';
  }
}

export function saveLocalGa4Id(measurementId: string): void {
  if (typeof window === 'undefined') return;
  const clean = extractGa4MeasurementId(measurementId);
  try {
    if (clean) {
      window.localStorage.setItem(GA4_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(GA4_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedLocalMetaPixelId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(META_PIXEL_STORAGE_KEY) || '';
    return extractMetaPixelId(raw);
  } catch {
    return '';
  }
}

export function saveLocalMetaPixelId(pixelId: string): void {
  if (typeof window === 'undefined') return;
  const clean = extractMetaPixelId(pixelId);
  try {
    if (clean) {
      window.localStorage.setItem(META_PIXEL_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(META_PIXEL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedLocalMetaDomainVerification(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(META_DOMAIN_STORAGE_KEY) || '';
    return extractMetaDomainVerification(raw);
  } catch {
    return '';
  }
}

export function saveLocalMetaDomainVerification(code: string): void {
  if (typeof window === 'undefined') return;
  const clean = extractMetaDomainVerification(code);
  try {
    if (clean) {
      window.localStorage.setItem(META_DOMAIN_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(META_DOMAIN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function getVisitorId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return `v-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `s-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function detectDevice(): 'Mobile' | 'Desktop' | 'Tablet' {
  if (typeof window === 'undefined') return 'Desktop';
  const width = window.innerWidth;
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua) || (width >= 640 && width < 1024 && 'ontouchstart' in window)) {
    return 'Tablet';
  }
  if (width < 768 || /mobi|android|iphone|ipod/.test(ua)) {
    return 'Mobile';
  }
  return 'Desktop';
}

function detectTrafficSource(): string {
  if (typeof document === 'undefined') return 'Direct';
  const ref = (document.referrer || '').toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get('utm_source')?.trim().toLowerCase() || '';
  const hasFbclid = params.has('fbclid');

  if (utmSource) {
    if (utmSource === 'ig' || utmSource === 'instagram') return 'Instagram Ads';
    if (utmSource === 'fb' || utmSource === 'facebook') return 'Facebook Ads';
    if (utmSource === 'meta' || utmSource === 'meta_ads') return 'Meta Ads';
    return utmSource.slice(0, 32);
  }
  if (hasFbclid) {
    return ref.includes('instagram') ? 'Instagram Ads' : 'Meta Ads';
  }
  if (!ref) return 'Direct';
  if (ref.includes('google.')) return 'Google Search';
  if (ref.includes('whatsapp') || ref.includes('wa.me')) return 'WhatsApp';
  if (ref.includes('instagram.com') || ref.includes('l.instagram.com')) return 'Instagram';
  if (ref.includes('facebook.com') || ref.includes('fb.com') || ref.includes('fb.me')) {
    return 'Facebook';
  }
  if (ref.includes('youtube')) return 'YouTube';
  try {
    const host = new URL(ref).hostname.replace(/^www\./, '');
    if (host && host !== window.location.hostname) return host.slice(0, 32);
  } catch {
    // Ignore malformed referrer
  }
  return 'Direct';
}

let queue: AnalyticsEventPayload[] = [];
let flushTimer: number | null = null;

function flushQueue() {
  if (flushTimer !== null) {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (queue.length === 0 || typeof window === 'undefined') return;
  const batch = queue.splice(0, 30);
  const body = JSON.stringify({ events: batch });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon('/api/analytics/track', blob)) {
        return;
      }
    }
  } catch {
    // Fall through to fetch
  }

  void fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {
    // Analytics must never break storefront UX
  });
}

function enqueue(partial: Omit<AnalyticsEventPayload, 'visitorId' | 'sessionId' | 'device' | 'source'>) {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;

  queue.push({
    ...partial,
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    device: detectDevice(),
    source: detectTrafficSource(),
  });

  if (queue.length >= 25) {
    flushQueue();
  } else if (flushTimer === null) {
    flushTimer = window.setTimeout(flushQueue, 1400);
  }
}

export function loadGoogleAnalyticsTag(measurementId: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const cleanId = extractGa4MeasurementId(measurementId);
  if (!cleanId || loadedGaId === cleanId) return;
  loadedGaId = cleanId;

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
  }
  window.gtag('js', new Date());
  window.gtag('config', cleanId, {
    send_page_view: false,
  });

  if (!document.querySelector(`script[data-ozaas-ga="${cleanId}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`;
    script.setAttribute('data-ozaas-ga', cleanId);
    document.head.appendChild(script);
  }
}

export function loadMetaPixel(pixelId: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const cleanId = extractMetaPixelId(pixelId);
  if (!cleanId || loadedMetaPixelId === cleanId) return;
  loadedMetaPixelId = cleanId;

  if (!window.fbq) {
    const fbqShim: NonNullable<Window['fbq']> = function (...args: unknown[]) {
      if (fbqShim.callMethod) {
        fbqShim.callMethod(...args);
      } else {
        fbqShim.queue = fbqShim.queue || [];
        fbqShim.queue.push(args);
      }
    };
    fbqShim.push = fbqShim;
    fbqShim.loaded = true;
    fbqShim.version = '2.0';
    fbqShim.queue = [];
    window.fbq = fbqShim;
    if (!window._fbq) window._fbq = fbqShim;
  }

  if (!document.querySelector('script[data-ozaas-meta-pixel="true"]')) {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    script.setAttribute('data-ozaas-meta-pixel', 'true');
    document.head.appendChild(script);
  }

  window.fbq('init', cleanId);
  window.fbq('track', 'PageView', {}, { eventID: createEventId('pv-init') });
}

export function applyMetaDomainVerificationTag(code: string) {
  if (typeof document === 'undefined') return;
  const clean = extractMetaDomainVerification(code);
  const existing = document.querySelector<HTMLMetaElement>(
    'meta[name="facebook-domain-verification"]'
  );
  if (!clean) {
    if (existing) existing.setAttribute('content', '');
    return;
  }
  if (existing) {
    existing.setAttribute('content', clean);
  } else {
    const meta = document.createElement('meta');
    meta.name = 'facebook-domain-verification';
    meta.content = clean;
    document.head.appendChild(meta);
  }
}

function trackMetaStandardEvent(
  eventName: string,
  params: Record<string, unknown>,
  eventId: string
) {
  if (typeof window === 'undefined' || !window.fbq || !loadedMetaPixelId) return;
  window.fbq('track', eventName, params, { eventID: eventId });
}

export async function initAnalyticsSession() {
  if (typeof window === 'undefined') return;

  const localSavedGa = getSavedLocalGa4Id();
  if (localSavedGa) {
    loadGoogleAnalyticsTag(localSavedGa);
  }
  const localSavedPixel = getSavedLocalMetaPixelId();
  if (localSavedPixel) {
    loadMetaPixel(localSavedPixel);
  }
  const localSavedDomainVerif = getSavedLocalMetaDomainVerification();
  if (localSavedDomainVerif) {
    applyMetaDomainVerificationTag(localSavedDomainVerif);
  }

  try {
    const resp = await fetch('/api/analytics/config', { cache: 'no-store' });
    if (resp.ok) {
      const cfg = (await resp.json()) as {
        measurementId?: string;
        metaPixelId?: string;
        metaDomainVerification?: string;
      };
      const cleanServerGa = extractGa4MeasurementId(cfg.measurementId || '');
      if (cleanServerGa) {
        saveLocalGa4Id(cleanServerGa);
        loadGoogleAnalyticsTag(cleanServerGa);
      }
      const cleanServerPixel = extractMetaPixelId(cfg.metaPixelId || '');
      if (cleanServerPixel) {
        saveLocalMetaPixelId(cleanServerPixel);
        loadMetaPixel(cleanServerPixel);
      }
      const cleanDomainVerif = extractMetaDomainVerification(
        cfg.metaDomainVerification || ''
      );
      if (cleanDomainVerif) {
        saveLocalMetaDomainVerification(cleanDomainVerif);
        applyMetaDomainVerificationTag(cleanDomainVerif);
      }
    }
  } catch {
    // Ignore offline config fetch failure
  }

  if (window.location.pathname.startsWith('/admin')) return;

  try {
    if (!window.sessionStorage.getItem(SESSION_STARTED_KEY)) {
      window.sessionStorage.setItem(SESSION_STARTED_KEY, '1');
      enqueue({
        type: 'visit',
        eventId: createEventId('visit'),
        path: window.location.pathname || '/',
      });
    }
  } catch {
    enqueue({
      type: 'visit',
      eventId: createEventId('visit'),
      path: window.location.pathname || '/',
    });
  }

  window.addEventListener('pagehide', flushQueue, { once: true });
}

export function trackPageView(path: string) {
  if (typeof window === 'undefined' || path.startsWith('/admin')) return;
  const eventId = createEventId('pv');
  enqueue({
    type: 'page_view',
    eventId,
    path,
  });
  if (window.gtag && loadedGaId) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: document.title,
    });
  }
  trackMetaStandardEvent('PageView', {}, eventId);
}

export function trackProductImpression(product: Product) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
  if (impressedProductsThisSession.has(product.id)) return;
  impressedProductsThisSession.add(product.id);
  enqueue({
    type: 'impression',
    productId: product.id,
    productTitle: product.title,
    category: product.category,
  });
}

export function trackHeroSlideImpression(slideId: string, title: string) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
  if (impressedHeroSlidesThisSession.has(slideId)) return;
  impressedHeroSlidesThisSession.add(slideId);
  enqueue({
    type: 'impression',
    target: 'hero_banner',
    productTitle: title,
  });
}

export function trackProductView(product: Product, unitPricePkr?: number) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
  const value = unitPricePkr ?? product.pricePkr;
  const eventId = createEventId('vc');

  enqueue({
    type: 'view_content',
    eventId,
    target: 'product_detail',
    path: `/?product=${encodeURIComponent(product.id)}`,
    productId: product.id,
    productTitle: product.title,
    category: product.category,
    valuePkr: value,
  });

  if (window.gtag && loadedGaId) {
    window.gtag('event', 'view_item', {
      currency: 'PKR',
      value,
      items: [
        {
          item_id: product.id,
          item_name: product.title,
          item_category: product.category,
          price: value,
        },
      ],
    });
  }

  trackMetaStandardEvent(
    'ViewContent',
    {
      content_ids: [product.id],
      content_name: product.title,
      content_category: product.category,
      content_type: 'product',
      value,
      currency: 'PKR',
    },
    eventId
  );
}

export function trackSearchQuery(searchQuery: string) {
  const clean = searchQuery.trim();
  if (
    typeof window === 'undefined' ||
    window.location.pathname.startsWith('/admin') ||
    clean.length < 2
  ) {
    return;
  }
  const eventId = createEventId('srch');
  enqueue({
    type: 'search',
    eventId,
    target: 'catalog_search',
    searchQuery: clean.slice(0, 120),
    path: window.location.pathname,
  });
  if (window.gtag && loadedGaId) {
    window.gtag('event', 'search', { search_term: clean });
  }
  trackMetaStandardEvent(
    'Search',
    { search_string: clean, content_type: 'product' },
    eventId
  );
}

export function trackClick(
  target: string,
  meta?: { product?: Product; path?: string; label?: string }
) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
  enqueue({
    type: 'click',
    target,
    path: meta?.path || window.location.pathname,
    productId: meta?.product?.id,
    productTitle: meta?.product?.title || meta?.label,
    category: meta?.product?.category,
  });
  if (window.gtag && loadedGaId) {
    window.gtag('event', meta?.product ? 'view_item' : 'select_content', {
      content_type: target,
      item_id: meta?.product?.id,
      item_name: meta?.product?.title || meta?.label,
    });
  }
}

export function trackAddToCartEvent(
  product: Product,
  quantity: number,
  unitPricePkr?: number
) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
  const unitPrice = unitPricePkr ?? product.pricePkr;
  const totalValue = unitPrice * quantity;
  const eventId = createEventId('atc');

  enqueue({
    type: 'add_to_cart',
    eventId,
    target: 'add_to_cart',
    productId: product.id,
    productTitle: product.title,
    category: product.category,
    valuePkr: totalValue,
  });
  enqueue({
    type: 'click',
    target: 'add_to_cart',
    productId: product.id,
    productTitle: product.title,
    category: product.category,
  });
  if (window.gtag && loadedGaId) {
    window.gtag('event', 'add_to_cart', {
      currency: 'PKR',
      value: totalValue,
      items: [
        {
          item_id: product.id,
          item_name: product.title,
          item_category: product.category,
          price: unitPrice,
          quantity,
        },
      ],
    });
  }
  trackMetaStandardEvent(
    'AddToCart',
    {
      content_ids: [product.id],
      content_name: product.title,
      content_category: product.category,
      content_type: 'product',
      contents: [{ id: product.id, quantity, item_price: unitPrice }],
      value: totalValue,
      currency: 'PKR',
    },
    eventId
  );
}

export function trackInitiateCheckout(items: CartItem[], subtotalPkr: number) {
  if (
    typeof window === 'undefined' ||
    window.location.pathname.startsWith('/admin') ||
    items.length === 0
  ) {
    return;
  }
  const eventId = createEventId('ic');
  const numItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const contentIds = items.map((i) => i.product.id);
  const contents = items.map((i) => ({
    id: i.product.id,
    quantity: i.quantity,
    item_price: i.unitPricePkr ?? i.product.pricePkr,
  }));

  enqueue({
    type: 'initiate_checkout',
    eventId,
    target: 'checkout',
    productId: contentIds[0],
    valuePkr: subtotalPkr,
  });

  if (window.gtag && loadedGaId) {
    window.gtag('event', 'begin_checkout', {
      currency: 'PKR',
      value: subtotalPkr,
      items: items.map((i) => ({
        item_id: i.product.id,
        item_name: i.product.title,
        price: i.unitPricePkr ?? i.product.pricePkr,
        quantity: i.quantity,
      })),
    });
  }

  trackMetaStandardEvent(
    'InitiateCheckout',
    {
      content_ids: contentIds,
      contents,
      content_type: 'product',
      num_items: numItems,
      value: subtotalPkr,
      currency: 'PKR',
    },
    eventId
  );
}

export function trackWhatsAppLead(meta?: {
  product?: Product;
  valuePkr?: number;
  label?: string;
}) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
  const eventId = createEventId('wa');
  enqueue({
    type: 'whatsapp_lead',
    eventId,
    target: 'whatsapp_order',
    productId: meta?.product?.id,
    productTitle: meta?.product?.title || meta?.label || 'WhatsApp Order',
    category: meta?.product?.category,
    valuePkr: meta?.valuePkr,
  });

  if (window.gtag && loadedGaId) {
    window.gtag('event', 'generate_lead', {
      currency: 'PKR',
      value: meta?.valuePkr ?? 0,
    });
  }

  trackMetaStandardEvent(
    'Contact',
    {
      content_name: meta?.product?.title || meta?.label || 'WhatsApp Order',
      content_category: meta?.product?.category || 'WhatsApp',
      ...(meta?.product ? { content_ids: [meta.product.id], content_type: 'product' } : {}),
      ...(meta?.valuePkr ? { value: meta.valuePkr, currency: 'PKR' } : {}),
    },
    eventId
  );
}

export function trackOrderCompleted(order: CODOrder) {
  if (typeof window === 'undefined') return;
  const eventId = createEventId('pur');
  enqueue({
    type: 'order',
    eventId,
    orderId: order.id,
    target: 'order_confirmed',
    productId: order.items[0]?.productId,
    valuePkr: order.totalPkr,
  });
  flushQueue();
  if (window.gtag && loadedGaId) {
    window.gtag('event', 'purchase', {
      transaction_id: order.id,
      currency: 'PKR',
      value: order.totalPkr,
      shipping: order.deliveryFeePkr,
      items: order.items.map((i) => ({
        item_id: i.productId,
        item_name: i.title,
        price: i.pricePkr,
        quantity: i.quantity,
      })),
    });
  }
  trackMetaStandardEvent(
    'Purchase',
    {
      order_id: order.id,
      content_ids: order.items.map((i) => i.productId),
      contents: order.items.map((i) => ({
        id: i.productId,
        quantity: i.quantity,
        item_price: i.pricePkr,
      })),
      content_type: 'product',
      num_items: order.items.reduce((sum, i) => sum + i.quantity, 0),
      value: order.totalPkr,
      currency: 'PKR',
    },
    eventId
  );
}
