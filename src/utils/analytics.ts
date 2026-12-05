import { CODOrder, Product } from '../types/store';

export type AnalyticsEventPayload = {
  type: 'visit' | 'page_view' | 'impression' | 'click' | 'add_to_cart' | 'order';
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
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const VISITOR_KEY = 'ozaas_analytics_vid_v1';
const SESSION_KEY = 'ozaas_analytics_sid_v1';
const SESSION_STARTED_KEY = 'ozaas_analytics_visit_logged_v1';
const impressedProductsThisSession = new Set<string>();
const impressedHeroSlidesThisSession = new Set<string>();
let loadedGaId = '';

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
  const utm = params.get('utm_source')?.trim();
  if (utm) return utm.slice(0, 32);
  if (!ref) return 'Direct';
  if (ref.includes('google.')) return 'Google Search';
  if (ref.includes('whatsapp') || ref.includes('wa.me')) return 'WhatsApp';
  if (ref.includes('facebook') || ref.includes('fb.com') || ref.includes('instagram')) {
    return 'Social Media';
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

  if (queue.length >= 8) {
    flushQueue();
  } else if (flushTimer === null) {
    flushTimer = window.setTimeout(flushQueue, 900);
  }
}

export function loadGoogleAnalyticsTag(measurementId: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const cleanId = measurementId.trim().toUpperCase();
  if (!/^G-[A-Z0-9]+$/.test(cleanId) || loadedGaId === cleanId) return;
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

export async function initAnalyticsSession() {
  if (typeof window === 'undefined') return;

  try {
    const resp = await fetch('/api/analytics/config');
    if (resp.ok) {
      const cfg = (await resp.json()) as { measurementId?: string };
      if (cfg.measurementId) {
        loadGoogleAnalyticsTag(cfg.measurementId);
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
        path: window.location.pathname || '/',
      });
    }
  } catch {
    enqueue({
      type: 'visit',
      path: window.location.pathname || '/',
    });
  }

  window.addEventListener('pagehide', flushQueue, { once: true });
}

export function trackPageView(path: string) {
  if (typeof window === 'undefined' || path.startsWith('/admin')) return;
  enqueue({
    type: 'page_view',
    path,
  });
  if (window.gtag && loadedGaId) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: document.title,
    });
  }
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

export function trackAddToCartEvent(product: Product, quantity: number) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
  enqueue({
    type: 'add_to_cart',
    target: 'add_to_cart',
    productId: product.id,
    productTitle: product.title,
    category: product.category,
    valuePkr: product.pricePkr * quantity,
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
      value: product.pricePkr * quantity,
      items: [
        {
          item_id: product.id,
          item_name: product.title,
          item_category: product.category,
          price: product.pricePkr,
          quantity,
        },
      ],
    });
  }
}

export function trackOrderCompleted(order: CODOrder) {
  if (typeof window === 'undefined') return;
  enqueue({
    type: 'order',
    target: 'order_confirmed',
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
}
