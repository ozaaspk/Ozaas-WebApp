import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import dotenv from 'dotenv';
import express from 'express';
import {
  calculateDeliveryFee,
  computeDerivedRates,
  DEFAULT_DELIVERY_CONFIG,
  estimateKarachiRoadDistanceKm,
  STORE_COORDINATES,
} from './server/deliveryCalculator.ts';
import type { DeliveryConfig, DeliveryZone } from './server/deliveryCalculator.ts';
import {
  buildAnalyticsReport,
  extractGa4MeasurementId,
  extractMetaDomainVerification,
  extractMetaPixelId,
  readAnalyticsConfig,
  recordAnalyticsEvents,
  writeAnalyticsConfig,
  writeMetaAdsConfig,
} from './server/analyticsStore.ts';
import type { AnalyticsRange } from './server/analyticsStore.ts';
import { forwardEventsToMetaCapi } from './server/metaCapi.ts';
import type { IncomingTrackItem } from './server/metaCapi.ts';
import { THERMEX_PRODUCTS } from './src/data/thermexCatalog.ts';
import {
  applySecurityHeaders,
  createRateLimiter,
  getSecurityShieldReport,
  scanAndSanitizeRequest,
} from './server/securityShield.ts';
import {
  cleanLocationDisplayLabel,
  detectDeliveryZoneFromCoords,
  findNearestKarachiNeighborhood,
  isWithinKarachiBounds,
  isWithinPakistanBounds,
  KARACHI_NEIGHBORHOODS,
} from './src/data/karachiAreas.ts';
import {
  listAllCountries,
  listAreasForCity,
  listCitiesByState,
  listStatesByCountry,
} from './server/locationDirectory.ts';
import { createCustomerReview, readReviews } from './server/reviewsStore.ts';
import {
  findOrderForTracking,
  readStoredOrders,
  saveServerOrder,
  updateServerOrderStatus,
} from './server/ordersStore.ts';
import {
  markCatalogDeleted,
  readCatalogOverrides,
  resetAllCatalogOverrides,
  upsertCatalogOverride,
} from './server/catalogStore.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Persistent config storage directory inside project root
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CONFIG_FILE_PATH = path.join(DATA_DIR, 'delivery-config.json');
const AUTH_FILE_PATH = path.join(DATA_DIR, 'admin-auth.json');

// Session signing key held in memory (falls back to random 32 bytes if unset)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface StoredAdminAuth {
  salt: string;
  hash: string;
  claimedAt: string;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readDeliveryConfig(): DeliveryConfig {
  ensureDataDir();
  try {
    if (fs.existsSync(CONFIG_FILE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE_PATH, 'utf8'));
      return {
        current_petrol_price_pkr:
          Number(parsed.current_petrol_price_pkr) ||
          DEFAULT_DELIVERY_CONFIG.current_petrol_price_pkr,
        bike_fuel_average_km_per_liter:
          Number(parsed.bike_fuel_average_km_per_liter) ||
          DEFAULT_DELIVERY_CONFIG.bike_fuel_average_km_per_liter,
        maintenance_and_rider_margin_per_km:
          Number(parsed.maintenance_and_rider_margin_per_km) >= 0
            ? Number(parsed.maintenance_and_rider_margin_per_km)
            : DEFAULT_DELIVERY_CONFIG.maintenance_and_rider_margin_per_km,
        base_fare_pkr:
          Number(parsed.base_fare_pkr) >= 0
            ? Number(parsed.base_fare_pkr)
            : DEFAULT_DELIVERY_CONFIG.base_fare_pkr,
        free_base_distance_km:
          Number(parsed.free_base_distance_km) >= 0
            ? Number(parsed.free_base_distance_km)
            : DEFAULT_DELIVERY_CONFIG.free_base_distance_km,
        max_karachi_distance_km:
          Number(parsed.max_karachi_distance_km) ||
          DEFAULT_DELIVERY_CONFIG.max_karachi_distance_km,
        nationwide_courier_fee_pkr:
          Number(parsed.nationwide_courier_fee_pkr) >= 0
            ? Number(parsed.nationwide_courier_fee_pkr)
            : DEFAULT_DELIVERY_CONFIG.nationwide_courier_fee_pkr,
        international_shipping_fee_pkr:
          Number(parsed.international_shipping_fee_pkr) >= 0
            ? Number(parsed.international_shipping_fee_pkr)
            : DEFAULT_DELIVERY_CONFIG.international_shipping_fee_pkr,
        updatedAt:
          typeof parsed.updatedAt === 'string'
            ? parsed.updatedAt
            : DEFAULT_DELIVERY_CONFIG.updatedAt,
      };
    }
  } catch {
    // Fall back to default config if file is unreadable
  }
  const initial = {
    ...DEFAULT_DELIVERY_CONFIG,
    updatedAt: new Date().toISOString(),
  };
  writeDeliveryConfig(initial);
  return initial;
}

function writeDeliveryConfig(config: DeliveryConfig) {
  ensureDataDir();
  const tmpPath = `${CONFIG_FILE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(config, null, 2), 'utf8');
  fs.renameSync(tmpPath, CONFIG_FILE_PATH);
}

function readStoredAdminAuth(): StoredAdminAuth | null {
  try {
    if (!fs.existsSync(AUTH_FILE_PATH)) return null;
    const raw = JSON.parse(fs.readFileSync(AUTH_FILE_PATH, 'utf8'));
    if (typeof raw.salt === 'string' && typeof raw.hash === 'string') {
      return raw as StoredAdminAuth;
    }
  } catch {
    // Ignore malformed auth file
  }
  return null;
}

function hashPasscode(passcode: string, saltHex: string): Buffer {
  return crypto.scryptSync(passcode, Buffer.from(saltHex, 'hex'), 64);
}

function verifyPasscodeTimingSafe(passcode: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(passcode).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 12 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    );
    return (
      decoded.role === 'admin' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function requireAdminAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  next();
}

function getMapsApiKey(): string | null {
  const key =
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

async function resolveDrivingDistanceKm(params: {
  distance_km?: unknown;
  customerLat?: unknown;
  customerLng?: unknown;
}): Promise<{ distanceKm: number | null; quotaExceeded: boolean }> {
  if (typeof params.distance_km === 'number' && Number.isFinite(params.distance_km)) {
    return { distanceKm: params.distance_km, quotaExceeded: false };
  }
  if (typeof params.distance_km === 'string' && params.distance_km.trim() !== '') {
    const parsed = Number(params.distance_km);
    if (Number.isFinite(parsed)) return { distanceKm: parsed, quotaExceeded: false };
  }

  const lat = Number(params.customerLat);
  const lng = Number(params.customerLng);
  if (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  ) {
    let quotaExceeded = false;
    const mapsKey = getMapsApiKey();
    if (mapsKey) {
      try {
        const resp = await fetch(
          'https://routes.googleapis.com/directions/v2:computeRoutes',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': mapsKey,
              'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
              'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
            },
            signal: AbortSignal.timeout(2200),
            body: JSON.stringify({
              origin: {
                location: {
                  latLng: {
                    latitude: STORE_COORDINATES.lat,
                    longitude: STORE_COORDINATES.lng,
                  },
                },
              },
              destination: {
                location: {
                  latLng: {
                    latitude: lat,
                    longitude: lng,
                  },
                },
              },
              travelMode: 'DRIVE',
              routingPreference: 'TRAFFIC_AWARE',
              units: 'METRIC',
            }),
          }
        );

        const data = (await resp.json().catch(() => ({}))) as {
          routes?: { distanceMeters?: number }[];
          error?: { status?: string };
        };

        if (resp.status === 429 || data.error?.status === 'RESOURCE_EXHAUSTED') {
          quotaExceeded = true;
        } else if (resp.ok) {
          const meters = data.routes?.[0]?.distanceMeters;
          if (typeof meters === 'number' && Number.isFinite(meters)) {
            return {
              distanceKm: Number((meters / 1000).toFixed(1)),
              quotaExceeded: false,
            };
          }
        }
      } catch {
        // Fall through cleanly to road-adjusted Haversine estimate
      }
    }
    return {
      distanceKm: estimateKarachiRoadDistanceKm(lat, lng),
      quotaExceeded,
    };
  }

  return { distanceKm: null, quotaExceeded: false };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');
  app.use(applySecurityHeaders);
  app.use(express.json({ limit: '2mb' }));

  const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'uploads');
  app.use(
    '/assets/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '30d',
      setHeaders(res) {
        res.setHeader('Cache-Control', 'public, max-age=2592000');
      },
    })
  );

  const apiFloodLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 600,
    label: 'api-general',
  });
  const adminAuthLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    maxRequests: 30,
    label: 'admin-auth',
  });
  const reviewSubmitLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 20,
    label: 'customer-reviews',
  });
  const orderCreateLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    maxRequests: 30,
    label: 'order-create',
  });
  const orderTrackLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    maxRequests: 45,
    label: 'order-tracking',
  });

  app.use('/api', (req, res, next) => {
    // Allow authenticated admin requests to bypass the storefront flood bucket
    // while keeping strict brute-force limits on auth endpoints below.
    const authHeader = req.headers.authorization;
    if (
      authHeader?.startsWith('Bearer ') &&
      verifyAdminToken(authHeader.slice('Bearer '.length).trim())
    ) {
      next();
      return;
    }
    apiFloodLimiter(req, res, next);
  });
  app.use('/api', scanAndSanitizeRequest);
  app.use('/api/admin/login', adminAuthLimiter);
  app.use('/api/admin/setup', adminAuthLimiter);
  app.use('/api/admin/google-login', adminAuthLimiter);
  app.use('/api/admin/set-passcode', adminAuthLimiter);
  app.use('/api/admin/sync-passcode', adminAuthLimiter);

  // Serve Google AdSense & Search Engine verification files directly with crisp headers
  app.get(['/ads.txt', '/robots.txt', '/sitemap.xml'], (req, res, next) => {
    const publicFile = path.resolve(
      process.cwd(),
      'public',
      req.path.replace(/^\//, '')
    );
    if (!fs.existsSync(publicFile)) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (req.path.endsWith('.xml')) {
      res.type('application/xml');
    } else {
      res.type('text/plain; charset=utf-8');
    }
    res.sendFile(publicFile);
  });

  // Cache static product/hero images aggressively and negotiate WebP (~74% smaller) automatically
  const publicAssetsDir = path.resolve(process.cwd(), 'public', 'assets');
  const distAssetsDir = path.resolve(process.cwd(), 'dist', 'assets');
  app.use('/assets', (req, res, next) => {
    res.setHeader(
      'Cache-Control',
      IS_PRODUCTION
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=86400, stale-while-revalidate=604800'
    );
    res.setHeader('Vary', 'Accept');

    const acceptHeader = req.headers.accept || '';
    if (
      (req.method === 'GET' || req.method === 'HEAD') &&
      acceptHeader.includes('image/webp') &&
      /\.(jpe?g|png)$/i.test(req.path)
    ) {
      let decodedRel = '';
      try {
        decodedRel = decodeURIComponent(req.path).replace(/^\/+/, '');
      } catch {
        next();
        return;
      }
      const baseDir =
        IS_PRODUCTION && fs.existsSync(distAssetsDir)
          ? distAssetsDir
          : publicAssetsDir;
      const targetWebp = path.resolve(baseDir, `${decodedRel}.webp`);
      if (
        targetWebp.startsWith(baseDir + path.sep) &&
        fs.existsSync(targetWebp)
      ) {
        res.type('image/webp');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.sendFile(targetWebp);
        return;
      }
    }
    next();
  });

  app.get('/api/admin/security-status', requireAdminAuth, (_req, res) => {
    res.json(getSecurityShieldReport());
  });

  // --- Admin Auth Status / First-Run Setup / Login ---
  app.get('/api/admin/auth-status', (_req, res) => {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    const stored = readStoredAdminAuth();
    res.json({
      requiresSetup: !envPass && !stored,
      usesEnvPasscode: Boolean(envPass) && !stored,
      usesCustomPasscode: Boolean(stored),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass || readStoredAdminAuth()) {
      res.status(403).json({
        error: 'Admin passcode is already configured.',
      });
      return;
    }

    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({
        error: 'Choose a passcode between 4 and 64 characters.',
      });
      return;
    }

    ensureDataDir();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscode(passcode, salt).toString('hex');
    const record: StoredAdminAuth = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    // Atomic exclusive creation prevents race-condition double claims
    try {
      fs.writeFileSync(AUTH_FILE_PATH, JSON.stringify(record, null, 2), {
        encoding: 'utf8',
        flag: 'wx',
      });
    } catch {
      res.status(403).json({ error: 'Admin passcode is already configured.' });
      return;
    }

    res.json({ token: signAdminToken(), authRecord: record });
  });

  app.post('/api/admin/set-passcode', requireAdminAuth, (req, res) => {
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({
        error: 'Choose a passcode between 4 and 64 characters.',
      });
      return;
    }

    ensureDataDir();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscode(passcode, salt).toString('hex');
    const record: StoredAdminAuth = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    const tmpPath = `${AUTH_FILE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), 'utf8');
    fs.renameSync(tmpPath, AUTH_FILE_PATH);

    res.json({ ok: true, authRecord: record });
  });

  async function verifyFirebaseOwnerIdToken(idToken: string): Promise<boolean> {
    if (!idToken) return false;
    let firebaseApiKey = '';
    try {
      const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
      if (fs.existsSync(cfgPath)) {
        const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
          apiKey?: string;
        };
        firebaseApiKey = cfg.apiKey?.trim() || '';
      }
    } catch {
      // Ignore config read error
    }
    if (!firebaseApiKey) return false;

    const lookupResp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    const lookupData = (await lookupResp.json().catch(() => ({}))) as {
      users?: { email?: string; emailVerified?: boolean }[];
    };

    const matchedUser = lookupData.users?.[0];
    const verifiedEmail = matchedUser?.email?.toLowerCase() || '';
    return (
      lookupResp.ok &&
      Boolean(matchedUser?.emailVerified) &&
      verifiedEmail === 'ozaaspk.com@gmail.com'
    );
  }

  app.post('/api/admin/sync-passcode', async (req, res) => {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length).trim()
        : '';
    const hasValidAdminBearer = bearerToken ? verifyAdminToken(bearerToken) : false;

    const idToken =
      typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';

    try {
      const authorized =
        hasValidAdminBearer || (await verifyFirebaseOwnerIdToken(idToken));
      if (!authorized) {
        res.status(403).json({
          error:
            'Only the verified OZAAS store owner can sync the saved passcode.',
        });
        return;
      }
    } catch {
      res.status(502).json({ error: 'Unable to verify owner authorization.' });
      return;
    }

    const salt =
      typeof req.body?.salt === 'string' ? req.body.salt.trim().toLowerCase() : '';
    const hash =
      typeof req.body?.hash === 'string' ? req.body.hash.trim().toLowerCase() : '';
    if (!/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{128}$/.test(hash)) {
      res.status(400).json({ error: 'Invalid passcode hash format.' });
      return;
    }

    ensureDataDir();
    const claimedAt =
      typeof req.body?.claimedAt === 'string' && req.body.claimedAt.length <= 40
        ? req.body.claimedAt
        : new Date().toISOString();
    const record: StoredAdminAuth = { salt, hash, claimedAt };
    const tmpPath = `${AUTH_FILE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), 'utf8');
    fs.renameSync(tmpPath, AUTH_FILE_PATH);

    res.json({ ok: true, usesCustomPasscode: true });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const stored = readStoredAdminAuth();
    if (stored) {
      const submittedBuf = hashPasscode(passcode, stored.salt);
      const storedBuf = Buffer.from(stored.hash, 'hex');
      if (
        submittedBuf.length !== storedBuf.length ||
        !crypto.timingSafeEqual(submittedBuf, storedBuf)
      ) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
      res.json({ token: signAdminToken() });
      return;
    }

    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      if (!verifyPasscodeTimingSafe(passcode, envPass)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
      res.json({ token: signAdminToken() });
      return;
    }

    res.status(409).json({
      error: 'Admin passcode has not been set up yet.',
      requiresSetup: true,
    });
  });

  app.post('/api/admin/google-login', async (req, res) => {
    const idToken =
      typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    if (!idToken) {
      res.status(400).json({ error: 'Google ID token is required.' });
      return;
    }

    try {
      const isVerifiedOwner = await verifyFirebaseOwnerIdToken(idToken);
      if (!isVerifiedOwner) {
        res.status(403).json({
          error:
            'Only the verified OZAAS store owner Google account (ozaaspk.com@gmail.com) can unlock Admin access.',
        });
        return;
      }

      res.json({ token: signAdminToken() });
    } catch {
      res.status(502).json({
        error: 'Unable to verify Google owner session right now.',
      });
    }
  });

  // --- Delivery Config & Calculation Endpoints (Karachi + Nationwide Pakistan + Worldwide) ---
  app.get('/api/delivery/config', (_req, res) => {
    const config = readDeliveryConfig();
    const derived = computeDerivedRates(config);
    res.json({
      ...config,
      fuel_cost_per_km: derived.fuel_cost_per_km,
      total_per_km_rate: derived.total_per_km_rate,
    });
  });

  app.put('/api/delivery/config', requireAdminAuth, (req, res) => {
    const current = readDeliveryConfig();
    const body = req.body ?? {};

    const nextPetrol =
      body.current_petrol_price_pkr !== undefined
        ? Number(body.current_petrol_price_pkr)
        : current.current_petrol_price_pkr;
    const nextAvg =
      body.bike_fuel_average_km_per_liter !== undefined
        ? Number(body.bike_fuel_average_km_per_liter)
        : current.bike_fuel_average_km_per_liter;
    const nextMargin =
      body.maintenance_and_rider_margin_per_km !== undefined
        ? Number(body.maintenance_and_rider_margin_per_km)
        : current.maintenance_and_rider_margin_per_km;
    const nextBaseFare =
      body.base_fare_pkr !== undefined
        ? Number(body.base_fare_pkr)
        : current.base_fare_pkr;
    const nextBaseKm =
      body.free_base_distance_km !== undefined
        ? Number(body.free_base_distance_km)
        : current.free_base_distance_km;
    const nextNationwideFee =
      body.nationwide_courier_fee_pkr !== undefined
        ? Number(body.nationwide_courier_fee_pkr)
        : current.nationwide_courier_fee_pkr;
    const nextInternationalFee =
      body.international_shipping_fee_pkr !== undefined
        ? Number(body.international_shipping_fee_pkr)
        : current.international_shipping_fee_pkr;

    if (
      !Number.isFinite(nextPetrol) ||
      nextPetrol < 50 ||
      nextPetrol > 2000 ||
      !Number.isFinite(nextAvg) ||
      nextAvg < 10 ||
      nextAvg > 120 ||
      !Number.isFinite(nextMargin) ||
      nextMargin < 0 ||
      nextMargin > 200 ||
      !Number.isFinite(nextBaseFare) ||
      nextBaseFare < 0 ||
      nextBaseFare > 2000 ||
      !Number.isFinite(nextBaseKm) ||
      nextBaseKm < 0 ||
      nextBaseKm > 20 ||
      !Number.isFinite(nextNationwideFee) ||
      nextNationwideFee < 0 ||
      nextNationwideFee > 10000 ||
      !Number.isFinite(nextInternationalFee) ||
      nextInternationalFee < 0 ||
      nextInternationalFee > 100000
    ) {
      res.status(400).json({
        error: 'Invalid delivery pricing parameters provided.',
      });
      return;
    }

    const updated: DeliveryConfig = {
      current_petrol_price_pkr: Number(nextPetrol.toFixed(2)),
      bike_fuel_average_km_per_liter: Number(nextAvg.toFixed(1)),
      maintenance_and_rider_margin_per_km: Number(nextMargin.toFixed(2)),
      base_fare_pkr: Math.round(nextBaseFare),
      free_base_distance_km: Number(nextBaseKm.toFixed(1)),
      max_karachi_distance_km: current.max_karachi_distance_km,
      nationwide_courier_fee_pkr: Math.round(nextNationwideFee),
      international_shipping_fee_pkr: Math.round(nextInternationalFee),
      updatedAt: new Date().toISOString(),
    };

    writeDeliveryConfig(updated);
    const derived = computeDerivedRates(updated);

    res.json({
      ...updated,
      fuel_cost_per_km: derived.fuel_cost_per_km,
      total_per_km_rate: derived.total_per_km_rate,
    });
  });

  // --- Location Reverse Geocode & Worldwide Area Matching ---
  app.post('/api/location/reverse-geocode', async (req, res) => {
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Valid latitude and longitude are required.' });
      return;
    }

    const inKarachiBounds = isWithinKarachiBounds(lat, lng);
    const inPakistanBounds = isWithinPakistanBounds(lat, lng);
    let deliveryZone: DeliveryZone = detectDeliveryZoneFromCoords(lat, lng);
    const nearest = findNearestKarachiNeighborhood(lat, lng);
    let areaLabel = nearest.label;
    let formattedAddress = inKarachiBounds
      ? `${nearest.label}, Karachi`
      : inPakistanBounds
      ? `${nearest.label}`
      : `${nearest.label}`;
    let outsideKarachi = !inKarachiBounds;
    let quotaExceeded = false;

    const mapsKey = getMapsApiKey();
    if (mapsKey) {
      try {
        const url = new URL('https://geocode.googleapis.com/v4/geocode/location');
        url.searchParams.append('location.latitude', String(lat));
        url.searchParams.append('location.longitude', String(lng));
        url.searchParams.append('languageCode', 'en');
        url.searchParams.append('regionCode', 'PK');

        const resp = await fetch(url.toString(), {
          method: 'GET',
          signal: AbortSignal.timeout(2200),
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsKey,
            'X-Goog-FieldMask':
              'results.placeId,results.formattedAddress,results.addressComponents',
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
        });

        const data = (await resp.json().catch(() => ({}))) as {
          results?: {
            formattedAddress?: string;
            addressComponents?: { longText?: string; shortText?: string; types?: string[] }[];
          }[];
          error?: { status?: string };
        };

        if (resp.status === 429 || data.error?.status === 'RESOURCE_EXHAUSTED') {
          quotaExceeded = true;
        } else if (resp.ok && Array.isArray(data.results) && data.results.length > 0) {
          const topResult = data.results[0];
          if (topResult.formattedAddress) {
            formattedAddress = topResult.formattedAddress;
            const lowerAddr = formattedAddress.toLowerCase();
            const countryComp = topResult.addressComponents?.find((c) =>
              c.types?.includes('country')
            );
            const localityComp = topResult.addressComponents?.find(
              (c) =>
                c.types?.includes('locality') ||
                c.types?.includes('administrative_area_level_2') ||
                c.types?.includes('administrative_area_level_1')
            )?.longText;
            const sublocality = topResult.addressComponents?.find(
              (c) =>
                c.types?.includes('sublocality_level_1') ||
                c.types?.includes('sublocality') ||
                c.types?.includes('neighborhood')
            )?.longText;

            const isPakistan =
              countryComp?.shortText === 'PK' ||
              lowerAddr.includes('pakistan') ||
              inPakistanBounds;

            if (!isPakistan) {
              deliveryZone = 'international';
              outsideKarachi = true;
              const countryName = countryComp?.longText || 'International';
              areaLabel = localityComp
                ? `${localityComp}, ${countryName}`
                : countryName;
            } else if (lowerAddr.includes('karachi') || inKarachiBounds) {
              deliveryZone = 'local';
              outsideKarachi = false;
              const matchedKnown = KARACHI_NEIGHBORHOODS.find(
                (n) =>
                  (n.zone || 'local') === 'local' &&
                  lowerAddr.includes(
                    n.label.split('(')[0].split('-')[0].trim().toLowerCase()
                  )
              );
              areaLabel = matchedKnown?.label || sublocality || cleanLocationDisplayLabel(nearest.label);
            } else {
              deliveryZone = 'nationwide';
              outsideKarachi = true;
              areaLabel = localityComp || cleanLocationDisplayLabel(nearest.label);
            }
          }
        }
      } catch {
        // Keep nearest matched city/area if Geocoding request fails
      }
    }

    res.json({
      areaLabel: cleanLocationDisplayLabel(areaLabel),
      formattedAddress: cleanLocationDisplayLabel(formattedAddress),
      lat,
      lng,
      deliveryZone,
      outsideKarachi,
      quotaExceeded,
    });
  });

  function sendCompressedLocationJson(
    req: express.Request,
    res: express.Response,
    payload: unknown
  ) {
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    const acceptEnc = req.headers['accept-encoding'] || '';
    const rawJson = JSON.stringify(payload);
    if (rawJson.length > 1024 && acceptEnc.includes('gzip')) {
      const gz = zlib.gzipSync(rawJson);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.send(gz);
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(rawJson);
  }

  // --- Hierarchical Location Directory (Countries -> States -> Cities -> Areas & Streets) ---
  app.get('/api/locations/countries', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    sendCompressedLocationJson(req, res, { countries: listAllCountries(q) });
  });

  app.get('/api/locations/states', (req, res) => {
    const countryCode =
      typeof req.query.countryCode === 'string'
        ? req.query.countryCode.slice(0, 8)
        : 'PK';
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    sendCompressedLocationJson(req, res, {
      states: listStatesByCountry(countryCode, q),
    });
  });

  app.get('/api/locations/cities', (req, res) => {
    const countryCode =
      typeof req.query.countryCode === 'string'
        ? req.query.countryCode.slice(0, 8)
        : 'PK';
    const stateCode =
      typeof req.query.stateCode === 'string'
        ? req.query.stateCode.slice(0, 16)
        : 'SD';
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    sendCompressedLocationJson(req, res, {
      cities: listCitiesByState(countryCode, stateCode, q),
    });
  });

  app.get('/api/locations/areas', (req, res) => {
    const countryCode =
      typeof req.query.countryCode === 'string'
        ? req.query.countryCode.slice(0, 8)
        : 'PK';
    const stateCode =
      typeof req.query.stateCode === 'string'
        ? req.query.stateCode.slice(0, 16)
        : 'SD';
    const cityName =
      typeof req.query.cityName === 'string'
        ? req.query.cityName.slice(0, 80)
        : 'Karachi';
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    sendCompressedLocationJson(req, res, {
      areas: listAreasForCity(countryCode, stateCode, cityName, q),
    });
  });

  // --- Backend-Only Delivery Fee Calculation Endpoint (Local + Nationwide + Worldwide) ---
  app.post('/api/delivery/calculate', async (req, res) => {
    const body = req.body ?? {};
    const outsideKarachi = Boolean(body.outsideKarachi);
    const areaLabel =
      typeof body.areaLabel === 'string' ? body.areaLabel.slice(0, 120) : undefined;
    const rawWeight = Number(body.cartWeightKg);
    const cartWeightKg =
      Number.isFinite(rawWeight) && rawWeight > 0 ? Math.min(200, rawWeight) : 1;

    const requestedZone =
      body.deliveryZone === 'local' ||
      body.deliveryZone === 'nationwide' ||
      body.deliveryZone === 'international'
        ? (body.deliveryZone as DeliveryZone)
        : undefined;

    const latRaw = body.customerLat ?? body.lat;
    const lngRaw = body.customerLng ?? body.lng;
    const latNum =
      latRaw !== undefined && latRaw !== null && latRaw !== '' ? Number(latRaw) : NaN;
    const lngNum =
      lngRaw !== undefined && lngRaw !== null && lngRaw !== '' ? Number(lngRaw) : NaN;

    const combinedLabel = `${areaLabel || ''} ${typeof body.formattedAddress === 'string' ? body.formattedAddress : ''}`.toLowerCase();
    const looksInternational =
      /\b(uae|dubai|abu dhabi|sharjah|saudi|riyadh|jeddah|qatar|doha|kuwait|oman|bahrain|united kingdom|london|manchester|birmingham|united states|new york|canada|toronto|australia|sydney|germany|turkey|malaysia)\b/.test(
        combinedLabel
      );
    const looksOutsideKarachiPk =
      !combinedLabel.includes('karachi') &&
      /\b(lahore|islamabad|rawalpindi|faisalabad|multan|peshawar|quetta|hyderabad|gujranwala|sialkot|bahawalpur|sukkur|abbottabad|sargodha|mardan|larkana|mirpurkhas|nawabshah|gwadar|gilgit|skardu|muzaffarabad|mirpur|punjab|balochistan|kpk|khyber)\b/.test(
        combinedLabel
      );

    const inferredZone: DeliveryZone =
      requestedZone ||
      (Number.isFinite(latNum) && Number.isFinite(lngNum)
        ? detectDeliveryZoneFromCoords(latNum, lngNum)
        : looksInternational
        ? 'international'
        : outsideKarachi || looksOutsideKarachiPk
        ? 'nationwide'
        : 'local');

    // Only query Google Routes driving distance for Karachi local rider dispatches
    let distanceKm: number | null = null;
    let quotaExceeded = false;
    if (inferredZone === 'local') {
      const resolved = await resolveDrivingDistanceKm({
        distance_km: body.distance_km,
        customerLat: latRaw,
        customerLng: lngRaw,
      });
      distanceKm = resolved.distanceKm;
      quotaExceeded = resolved.quotaExceeded;
    } else if (
      Number.isFinite(latNum) &&
      Number.isFinite(lngNum) &&
      latNum >= -90 &&
      latNum <= 90 &&
      lngNum >= -180 &&
      lngNum <= 180
    ) {
      distanceKm = estimateKarachiRoadDistanceKm(latNum, lngNum);
    }

    const effectiveDistanceKm =
      distanceKm !== null && distanceKm >= 0 ? distanceKm : 15;

    const config = readDeliveryConfig();
    const result = calculateDeliveryFee({
      distanceKm: effectiveDistanceKm,
      config,
      deliveryZone: inferredZone,
      outsideKarachi,
      areaLabel,
      cartWeightKg,
    });

    res.json({
      deliverable: true,
      delivery_zone: result.delivery_zone,
      delivery_tier_label: result.delivery_tier_label,
      estimated_days: result.estimated_days,
      parcel_weight_kg: result.parcel_weight_kg,
      distance_km: result.distance_km,
      total_delivery_fee_pkr: result.total_delivery_fee_pkr,
      currency: 'PKR',
      quotaExceeded,
    });
  });

  function resolvePublicOrigin(req: express.Request): string {
    const envOrigin = process.env.APP_URL?.trim().replace(/\/+$/, '');
    if (envOrigin && /^https?:\/\//i.test(envOrigin)) {
      return envOrigin;
    }
    const rawHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : req.headers.host;
    const rawProto =
      typeof req.headers['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto'].split(',')[0].trim()
        : req.protocol || 'https';
    if (rawHost && /^[a-zA-Z0-9.:-]+$/.test(rawHost)) {
      const safeProto = rawProto === 'http' ? 'http' : 'https';
      return `${safeProto}://${rawHost}`;
    }
    return 'https://ozaaspk.com';
  }

  function escapeHtmlAttr(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeCsvCell(value: string | number | undefined): string {
    const raw = value === undefined ? '' : String(value);
    const cleaned = raw.replace(/\r?\n/g, ' ').trim();
    if (/[",]/.test(cleaned)) {
      return `"${cleaned.replace(/"/g, '""')}"`;
    }
    return cleaned;
  }

  function mapGoogleProductCategory(category: string): string {
    if (category === 'Water Coolers') return 'Home & Garden > Kitchen & Dining > Kitchen Appliances > Water Coolers';
    if (category === 'Insulated Hotpots') return 'Home & Garden > Kitchen & Dining > Cookware & Bakeware';
    if (category === 'Giftsets') return 'Home & Garden > Kitchen & Dining > Tableware';
    return 'Home & Garden > Kitchen & Dining > Food & Beverage Carriers > Thermoses';
  }

  function injectMetaServerTags(html: string, req: express.Request): string {
    const cfg = readAnalyticsConfig();
    const origin = resolvePublicOrigin(req);
    const verifCode = cfg.metaDomainVerification || '';
    let nextHtml = html
      .replace(
        /<meta\s+name="facebook-domain-verification"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="facebook-domain-verification" content="${escapeHtmlAttr(verifCode)}" />`
      )
      .replace(
        /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="canonical" href="${escapeHtmlAttr(`${origin}/`)}" />`
      )
      .replace(
        /<link\s+rel="image_src"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="image_src" href="${escapeHtmlAttr(`${origin}/ozaas-share-card-v2.jpg`)}" />`
      )
      .replace(
        /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:url" content="${escapeHtmlAttr(`${origin}/`)}" />`
      )
      .replace(
        /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:image" content="${escapeHtmlAttr(`${origin}/ozaas-share-card-v2.jpg`)}" />`
      )
      .replace(
        /<meta\s+property="og:image:url"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:image:url" content="${escapeHtmlAttr(`${origin}/ozaas-share-card-v2.jpg`)}" />`
      )
      .replace(
        /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:image:secure_url" content="${escapeHtmlAttr(`${origin}/ozaas-share-card-v2.jpg`)}" />`
      )
      .replace(
        /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:image" content="${escapeHtmlAttr(`${origin}/ozaas-share-card-v2.jpg`)}" />`
      );

    const requestedProductId =
      typeof req.query.product === 'string' ? req.query.product.trim() : '';
    if (requestedProductId) {
      const matched = THERMEX_PRODUCTS.find((p) => p.id === requestedProductId);
      if (matched) {
        const productTitle = escapeHtmlAttr(`${matched.title} | OZAAS Official Thermex`);
        const productDesc = escapeHtmlAttr(
          `${matched.description.slice(0, 150)} · Rs. ${matched.pricePkr.toLocaleString('en-PK')} COD Pakistan.`
        );
        const absImg = escapeHtmlAttr(
          matched.image.startsWith('http') ? matched.image : `${origin}${matched.image}`
        );
        const absUrl = escapeHtmlAttr(`${origin}/?product=${encodeURIComponent(matched.id)}`);

        nextHtml = nextHtml
          .replace(/<title>[^<]*<\/title>/i, `<title>${productTitle}</title>`)
          .replace(
            /<link\s+rel="image_src"\s+href="[^"]*"\s*\/?>/i,
            `<link rel="image_src" href="${absImg}" />`
          )
          .replace(
            /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:title" content="${productTitle}" />`
          )
          .replace(
            /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:description" content="${productDesc}" />`
          )
          .replace(
            /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:url" content="${absUrl}" />`
          )
          .replace(
            /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:image" content="${absImg}" />`
          )
          .replace(
            /<meta\s+property="og:image:url"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:image:url" content="${absImg}" />`
          )
          .replace(
            /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:image:secure_url" content="${absImg}" />`
          )
          .replace(
            /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:type" content="product" />\n    <meta property="product:brand" content="Thermex" />\n    <meta property="product:availability" content="${matched.stockStatus === 'Out of Stock' ? 'out of stock' : 'in stock'}" />\n    <meta property="product:condition" content="new" />\n    <meta property="product:price:amount" content="${matched.pricePkr}" />\n    <meta property="product:price:currency" content="PKR" />\n    <meta property="product:retailer_item_id" content="${escapeHtmlAttr(matched.id)}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
            `<meta name="twitter:title" content="${productTitle}" />`
          )
          .replace(
            /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
            `<meta name="twitter:description" content="${productDesc}" />`
          )
          .replace(
            /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
            `<meta name="twitter:image" content="${absImg}" />`
          );
      }
    }

    return nextHtml;
  }

  // --- Meta Commerce Manager / Advantage+ Catalog Data Feed (CSV) ---
  app.get(['/meta-catalog.csv', '/api/meta/catalog.csv'], (req, res) => {
    const origin = resolvePublicOrigin(req);
    const header = [
      'id',
      'title',
      'description',
      'availability',
      'condition',
      'price',
      'sale_price',
      'link',
      'image_link',
      'brand',
      'google_product_category',
      'item_group_id',
      'custom_label_0',
    ].join(',');

    const rows = THERMEX_PRODUCTS.map((p) => {
      const hasDiscount =
        typeof p.comparePricePkr === 'number' && p.comparePricePkr > p.pricePkr;
      const regularPrice = hasDiscount
        ? `${p.comparePricePkr}.00 PKR`
        : `${p.pricePkr}.00 PKR`;
      const salePrice = hasDiscount ? `${p.pricePkr}.00 PKR` : '';
      const imgUrl = p.image.startsWith('http')
        ? p.image
        : `${origin}${p.image.startsWith('/') ? '' : '/'}${p.image}`;
      const productUrl = `${origin}/?product=${encodeURIComponent(p.id)}`;
      const availability =
        p.stockStatus === 'Out of Stock' ? 'out of stock' : 'in stock';

      return [
        escapeCsvCell(p.id),
        escapeCsvCell(p.title),
        escapeCsvCell(p.description),
        escapeCsvCell(availability),
        'new',
        escapeCsvCell(regularPrice),
        escapeCsvCell(salePrice),
        escapeCsvCell(productUrl),
        escapeCsvCell(imgUrl),
        escapeCsvCell(p.brand || 'Thermex'),
        escapeCsvCell(mapGoogleProductCategory(p.category)),
        escapeCsvCell(p.series || p.category),
        escapeCsvCell(p.category),
      ].join(',');
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=900');
    res.send([header, ...rows].join('\n'));
  });

  // --- Real Traffic, Views, Impressions & Clicks Analytics Endpoints ---
  app.get('/api/analytics/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cfg = readAnalyticsConfig();
    res.json({
      measurementId: cfg.gaMeasurementId,
      metaPixelId: cfg.metaPixelId,
      metaDomainVerification: cfg.metaDomainVerification,
    });
  });

  app.post('/api/analytics/track', (req, res) => {
    const body = req.body ?? {};
    const eventsList: IncomingTrackItem[] = Array.isArray(body.events)
      ? body.events
      : body.type
      ? [body]
      : [];
    const recorded = recordAnalyticsEvents(eventsList);
    forwardEventsToMetaCapi(eventsList, req);
    res.json({ ok: true, recorded });
  });

  app.get('/api/admin/analytics', requireAdminAuth, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawRange =
      typeof req.query.range === 'string' ? req.query.range : '30d';
    const range: AnalyticsRange =
      rawRange === '24h' ||
      rawRange === '7d' ||
      rawRange === '30d' ||
      rawRange === 'all'
        ? rawRange
        : '30d';
    res.json(buildAnalyticsReport(range));
  });

  app.post('/api/admin/analytics-config', requireAdminAuth, (req, res) => {
    const rawInput =
      typeof req.body?.measurementId === 'string'
        ? req.body.measurementId.trim()
        : '';
    const extractedId = rawInput ? extractGa4MeasurementId(rawInput) : '';
    if (rawInput && !/^G-[A-Z0-9]{6,16}$/.test(extractedId)) {
      res.status(400).json({
        error:
          'Enter a valid Google Analytics 4 Measurement ID starting with G- (e.g. G-ABC123XYZ).',
      });
      return;
    }
    const saved = writeAnalyticsConfig(extractedId);
    res.json({ ok: true, measurementId: saved.gaMeasurementId });
  });

  app.post('/api/admin/meta-config', requireAdminAuth, (req, res) => {
    const body = req.body ?? {};
    const hasPixelField = body.metaPixelId !== undefined;
    const rawPixel =
      typeof body.metaPixelId === 'string' ? body.metaPixelId.trim() : '';
    const extractedPixel = rawPixel ? extractMetaPixelId(rawPixel) : '';
    if (hasPixelField && rawPixel && !/^\d{10,20}$/.test(extractedPixel)) {
      res.status(400).json({
        error:
          'Enter a valid numeric Meta Pixel ID (12–18 digits) or paste the full Meta Pixel code.',
      });
      return;
    }

    const hasDomainField = body.metaDomainVerification !== undefined;
    const rawDomain =
      typeof body.metaDomainVerification === 'string'
        ? body.metaDomainVerification.trim()
        : '';
    const extractedDomain = rawDomain
      ? extractMetaDomainVerification(rawDomain)
      : '';
    if (
      hasDomainField &&
      rawDomain &&
      !/^[a-zA-Z0-9_-]{8,80}$/.test(extractedDomain)
    ) {
      res.status(400).json({
        error:
          'Enter a valid Meta domain verification code or paste the full <meta name="facebook-domain-verification" ...> tag.',
      });
      return;
    }

    let capiUpdate: string | null | undefined = undefined;
    if (body.clearCapiToken === true) {
      capiUpdate = null;
    } else if (typeof body.metaCapiAccessToken === 'string') {
      const trimmedToken = body.metaCapiAccessToken.trim();
      if (trimmedToken) {
        capiUpdate = trimmedToken;
      }
    }

    const saved = writeMetaAdsConfig({
      metaPixelId: hasPixelField ? extractedPixel : undefined,
      metaDomainVerification: hasDomainField ? extractedDomain : undefined,
      metaCapiAccessToken: capiUpdate,
      metaTestEventCode:
        typeof body.metaTestEventCode === 'string'
          ? body.metaTestEventCode
          : undefined,
    });

    res.json({
      ok: true,
      metaPixelId: saved.metaPixelId,
      metaDomainVerification: saved.metaDomainVerification,
      hasMetaCapiToken: Boolean(saved.metaCapiAccessToken),
      metaTestEventCode: saved.metaTestEventCode || '',
    });
  });

  // --- Verified Customer Reviews & Photo Uploads ---
  app.get('/api/reviews', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const productId =
      typeof req.query.productId === 'string' ? req.query.productId.slice(0, 80) : undefined;
    const reviews = readReviews(productId);
    res.json({ reviews });
  });

  app.post('/api/reviews', reviewSubmitLimiter, (req, res) => {
    try {
      const review = createCustomerReview(req.body ?? {});
      res.status(201).json({ review });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to submit review.';
      res.status(400).json({ error: message });
    }
  });

  // --- Cross-Device Orders & Guest Order Tracking ---
  app.post('/api/orders', orderCreateLimiter, (req, res) => {
    const result = saveServerOrder(req.body ?? {});
    if (result.error || !result.order) {
      res.status(400).json({ error: result.error || 'Could not save order.' });
      return;
    }
    res.status(201).json({ ok: true, order: result.order });
  });

  app.post('/api/orders/track', orderTrackLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const orderId = typeof body.orderId === 'string' ? body.orderId : '';
    const phoneLast4 =
      typeof body.phoneLast4 === 'string' ? body.phoneLast4 : '';
    const result = findOrderForTracking(orderId, phoneLast4);
    if (result.error || !result.order) {
      res.status(404).json({
        error:
          result.error ||
          'Order could not be found. Check your Order ID and last 4 phone digits.',
      });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ order: result.order });
  });

  app.get('/api/admin/orders', requireAdminAuth, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ orders: readStoredOrders() });
  });

  app.put('/api/admin/orders/:id/status', requireAdminAuth, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const status = body.status;
    if (
      status !== 'Pending' &&
      status !== 'Out for Delivery - Ozaas Rider' &&
      status !== 'Delivered'
    ) {
      res.status(400).json({ error: 'Invalid order status value.' });
      return;
    }

    let updated = updateServerOrderStatus(req.params.id, status);
    if (!updated && body.order && typeof body.order === 'object') {
      const saved = saveServerOrder({
        ...(body.order as Record<string, unknown>),
        id: req.params.id,
      });
      if (saved.order) {
        updated = updateServerOrderStatus(saved.order.id, status) || saved.order;
      }
    }

    if (!updated) {
      res.status(404).json({ error: 'Order record not found on server.' });
      return;
    }

    res.json({ ok: true, order: updated });
  });

  // --- Cross-Device Catalog Overrides & Admin Image Upload ---
  app.get('/api/catalog', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ overrides: readCatalogOverrides() });
  });

  app.put('/api/admin/catalog/:id', requireAdminAuth, (req, res) => {
    const override = upsertCatalogOverride(
      req.params.id,
      (req.body ?? {}) as Record<string, unknown>
    );
    if (!override) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    res.json({ ok: true, override });
  });

  app.delete('/api/admin/catalog/:id', requireAdminAuth, (req, res) => {
    markCatalogDeleted(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/catalog/reset', requireAdminAuth, (_req, res) => {
    resetAllCatalogOverrides();
    res.json({ ok: true });
  });

  app.post('/api/admin/upload-image', requireAdminAuth, (req, res) => {
    try {
      const dataUrl =
        typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
      const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
        dataUrl
      );
      if (!match) {
        res
          .status(400)
          .json({ error: 'Only JPEG, PNG, or WebP images are supported.' });
        return;
      }

      const rawExt = match[1].toLowerCase();
      const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 900 * 1024) {
        res
          .status(400)
          .json({ error: 'Image must be non-empty and under 900 KB.' });
        return;
      }

      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      const filename = `prod-${Date.now()}-${crypto
        .randomBytes(4)
        .toString('hex')}.${ext}`;
      const targetPath = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ url: `/assets/uploads/${filename}` });
    } catch {
      res.status(500).json({ error: 'Could not save uploaded product photo.' });
    }
  });

  // --- Vite Dev Middleware / Production Static Serving ---
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'ozaas-safe-hmr-noop',
          enforce: 'post',
          transform(code, id) {
            const normalizedId = id.replace(/\\/g, '/');
            if (!normalizedId.endsWith('/vite/dist/client/client.mjs')) {
              return;
            }
            const patched = code
              .replace(
                'ws.send(JSON.stringify(data));',
                'if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(data));'
              )
              .replace(
                'async connect(handlers) {',
                'async connect(_handlers) { return;'
              );
            if (patched !== code) {
              return { code: patched, map: null };
            }
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        forwardConsole: false,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.get(
      [
        '/',
        '/admin',
        '/track',
        '/track-order',
        '/about',
        '/contact',
        '/privacy-policy',
        '/cookie-policy',
        '/terms',
        '/terms-of-service',
        '/disclaimer',
        '/shipping-policy',
        '/refund-policy',
        '/return-policy',
        '/data-deletion',
        '/account-deletion',
        '/delete-account',
      ],
      async (req, res, next) => {
        try {
          const templatePath = path.resolve(process.cwd(), 'index.html');
          const rawHtml = fs.readFileSync(templatePath, 'utf8');
          const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
          const finalHtml = injectMetaServerTags(transformed, req);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
        } catch (err) {
          next(err);
        }
      }
    );
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '7d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (/\.(js|css|woff2|jpg|jpeg|png|svg|webp)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      const distHtmlPath = path.join(distDir, 'index.html');
      if (fs.existsSync(distHtmlPath)) {
        const rawHtml = fs.readFileSync(distHtmlPath, 'utf8');
        res
          .status(200)
          .set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-cache' })
          .end(injectMetaServerTags(rawHtml, req));
        return;
      }
      res.sendFile(distHtmlPath);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`OZAAS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start OZAAS server:', err);
  process.exit(1);
});
