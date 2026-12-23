import crypto from 'node:crypto';
import type express from 'express';
import { readAnalyticsConfig } from './analyticsStore.ts';

const PIXEL_TO_CAPI_EVENT: Record<string, string> = {
  visit: 'PageView',
  page_view: 'PageView',
  view_content: 'ViewContent',
  search: 'Search',
  add_to_cart: 'AddToCart',
  initiate_checkout: 'InitiateCheckout',
  order: 'Purchase',
  whatsapp_lead: 'Contact',
};

function sha256Lower(value: string): string {
  return crypto
    .createHash('sha256')
    .update(value.trim().toLowerCase())
    .digest('hex');
}

function getClientIp(req: express.Request): string | undefined {
  const fwd = req.headers['x-forwarded-for'];
  const raw =
    typeof fwd === 'string'
      ? fwd.split(',')[0].trim()
      : Array.isArray(fwd) && fwd.length > 0
      ? fwd[0].trim()
      : req.ip;
  return raw ? raw.replace(/::ffff:/g, '').slice(0, 64) : undefined;
}

export interface IncomingTrackItem {
  type?: string;
  eventId?: string;
  path?: string;
  productId?: string;
  productTitle?: string;
  category?: string;
  target?: string;
  valuePkr?: number;
  searchQuery?: string;
  orderId?: string;
  sourceUrl?: string;
}

/**
 * Forwards deduplicated conversion events to Meta Conversions API (Graph API v21.0)
 * when both Meta Pixel ID and a server-side CAPI Access Token are configured.
 * Strictly validates Pixel ID format before making an outbound request to graph.facebook.com.
 */
export function forwardEventsToMetaCapi(
  items: IncomingTrackItem[],
  req: express.Request
): void {
  const cfg = readAnalyticsConfig();
  const pixelId = cfg.metaPixelId?.trim();
  const accessToken = cfg.metaCapiAccessToken?.trim();

  if (!pixelId || !accessToken || !/^\d{10,20}$/.test(pixelId)) {
    return;
  }

  const clientIp = getClientIp(req);
  const userAgent =
    typeof req.headers['user-agent'] === 'string'
      ? req.headers['user-agent'].slice(0, 350)
      : undefined;

  const host =
    (typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim()
      : req.headers.host) || 'ozaaspk.com';
  const proto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim()
      : req.protocol || 'https';
  const origin = `${proto}://${host}`;

  const data: Record<string, unknown>[] = [];
  const nowSec = Math.floor(Date.now() / 1000);

  for (const item of items.slice(0, 20)) {
    const eventName = item.type ? PIXEL_TO_CAPI_EVENT[item.type] : undefined;
    if (!eventName) continue;

    const customData: Record<string, unknown> = {
      currency: 'PKR',
    };

    if (typeof item.valuePkr === 'number' && Number.isFinite(item.valuePkr)) {
      customData.value = Math.max(0, Math.round(item.valuePkr));
    }
    if (item.productId) {
      customData.content_ids = [String(item.productId).slice(0, 80)];
      customData.content_type = 'product';
    }
    if (item.productTitle) {
      customData.content_name = String(item.productTitle).slice(0, 140);
    }
    if (item.category) {
      customData.content_category = String(item.category).slice(0, 80);
    }
    if (item.searchQuery) {
      customData.search_string = String(item.searchQuery).slice(0, 120);
    }
    if (item.orderId) {
      customData.order_id = String(item.orderId).slice(0, 64);
    }

    const userData: Record<string, unknown> = {
      country: [sha256Lower('pk')],
    };
    if (clientIp) userData.client_ip_address = clientIp;
    if (userAgent) userData.client_user_agent = userAgent;

    const safePath =
      typeof item.path === 'string' && item.path.startsWith('/')
        ? item.path.slice(0, 160)
        : '/';

    const payload: Record<string, unknown> = {
      event_name: eventName,
      event_time: nowSec,
      action_source: 'website',
      event_source_url: `${origin}${safePath}`,
      user_data: userData,
      custom_data: customData,
    };

    if (typeof item.eventId === 'string' && item.eventId.trim()) {
      payload.event_id = item.eventId.trim().slice(0, 80);
    }

    data.push(payload);
  }

  if (data.length === 0) return;

  const body: Record<string, unknown> = {
    data,
    access_token: accessToken,
  };
  if (cfg.metaTestEventCode?.trim()) {
    body.test_event_code = cfg.metaTestEventCode.trim().slice(0, 40);
  }

  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events`;
  void fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(4500),
    body: JSON.stringify(body),
  }).catch(() => {
    // Never disrupt storefront traffic if Graph API is temporarily unreachable
  });
}
