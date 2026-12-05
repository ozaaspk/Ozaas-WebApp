import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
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
  readAnalyticsConfig,
  recordAnalyticsEvents,
  writeAnalyticsConfig,
} from './server/analyticsStore.ts';
import type { AnalyticsRange } from './server/analyticsStore.ts';
import {
  detectDeliveryZoneFromCoords,
  findNearestKarachiNeighborhood,
  isWithinKarachiBounds,
  isWithinPakistanBounds,
  KARACHI_NEIGHBORHOODS,
} from './src/data/karachiAreas.ts';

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
  app.use(express.json({ limit: '1mb' }));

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

    res.json({ token: signAdminToken() });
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

    res.json({ ok: true });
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

    if (!firebaseApiKey) {
      res.status(500).json({ error: 'Firebase configuration missing on server.' });
      return;
    }

    try {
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
      const isVerifiedOwner =
        Boolean(matchedUser?.emailVerified) &&
        verifiedEmail === 'ozaaspk.com@gmail.com';

      if (!lookupResp.ok || !isVerifiedOwner) {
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
              areaLabel = matchedKnown?.label || sublocality || nearest.label;
            } else {
              deliveryZone = 'nationwide';
              outsideKarachi = true;
              areaLabel = localityComp
                ? `${localityComp}, Pakistan`
                : nearest.label;
            }
          }
        }
      } catch {
        // Keep nearest matched city/area if Geocoding request fails
      }
    }

    res.json({
      areaLabel,
      formattedAddress,
      lat,
      lng,
      deliveryZone,
      outsideKarachi,
      quotaExceeded,
    });
  });

  // --- Backend-Only Delivery Fee Calculation Endpoint (Local + Nationwide + Worldwide) ---
  app.post('/api/delivery/calculate', async (req, res) => {
    const body = req.body ?? {};
    const outsideKarachi = Boolean(body.outsideKarachi);
    const requestedZone =
      body.deliveryZone === 'local' ||
      body.deliveryZone === 'nationwide' ||
      body.deliveryZone === 'international'
        ? (body.deliveryZone as DeliveryZone)
        : undefined;

    const { distanceKm, quotaExceeded } = await resolveDrivingDistanceKm({
      distance_km: body.distance_km,
      customerLat: body.customerLat,
      customerLng: body.customerLng,
    });

    const effectiveDistanceKm =
      distanceKm !== null && distanceKm >= 0 ? distanceKm : 15;

    const latNum = Number(body.customerLat);
    const lngNum = Number(body.customerLng);
    const inferredZone: DeliveryZone | undefined =
      requestedZone ||
      (Number.isFinite(latNum) && Number.isFinite(lngNum)
        ? detectDeliveryZoneFromCoords(latNum, lngNum)
        : undefined);

    const config = readDeliveryConfig();
    const result = calculateDeliveryFee({
      distanceKm: effectiveDistanceKm,
      config,
      deliveryZone: inferredZone,
      outsideKarachi,
    });

    res.json({
      deliverable: true,
      delivery_zone: result.delivery_zone,
      delivery_tier_label: result.delivery_tier_label,
      total_delivery_fee_pkr: result.total_delivery_fee_pkr,
      currency: 'PKR',
      quotaExceeded,
    });
  });

  // --- Real Traffic, Views, Impressions & Clicks Analytics Endpoints ---
  app.get('/api/analytics/config', (_req, res) => {
    const cfg = readAnalyticsConfig();
    res.json({ measurementId: cfg.gaMeasurementId });
  });

  app.post('/api/analytics/track', (req, res) => {
    const body = req.body ?? {};
    const eventsList = Array.isArray(body.events)
      ? body.events
      : body.type
      ? [body]
      : [];
    const recorded = recordAnalyticsEvents(eventsList);
    res.json({ ok: true, recorded });
  });

  app.get('/api/admin/analytics', requireAdminAuth, (req, res) => {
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
    const rawId =
      typeof req.body?.measurementId === 'string'
        ? req.body.measurementId.trim().toUpperCase()
        : '';
    if (rawId && !/^G-[A-Z0-9]{6,16}$/.test(rawId)) {
      res.status(400).json({
        error:
          'Enter a valid Google Analytics 4 Measurement ID starting with G- (e.g. G-ABC123XYZ).',
      });
      return;
    }
    const saved = writeAnalyticsConfig(rawId);
    res.json({ ok: true, measurementId: saved.gaMeasurementId });
  });

  // --- Vite Dev Middleware / Production Static Serving ---
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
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
