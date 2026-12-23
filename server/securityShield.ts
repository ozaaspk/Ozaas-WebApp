import type express from 'express';

export interface SecurityAlertEntry {
  id: string;
  ts: number;
  category: 'malware_payload' | 'rate_limit' | 'prototype_pollution' | 'path_traversal';
  detail: string;
  path: string;
  ip: string;
}

const shieldState = {
  startedAt: Date.now(),
  scannedRequests: 0,
  blockedThreats: 0,
  rateLimitedRequests: 0,
  recentAlerts: [] as SecurityAlertEntry[],
};

const THREAT_SIGNATURES: {
  name: string;
  category: SecurityAlertEntry['category'];
  pattern: RegExp;
}[] = [
  {
    name: 'Script Injection Tag',
    category: 'malware_payload',
    pattern: /<\s*script\b[^>]*>|<\/\s*script\s*>/i,
  },
  {
    name: 'Inline JS Event Handler',
    category: 'malware_payload',
    pattern: /\bon(?:error|load|click|mouseover|focus|submit|input)\s*=/i,
  },
  {
    name: 'Executable URI Scheme',
    category: 'malware_payload',
    pattern: /\b(?:javascript|vbscript)\s*:|data\s*:\s*text\/html/i,
  },
  {
    name: 'SVG Script Payload',
    category: 'malware_payload',
    pattern: /<\s*svg\b[^>]*(?:onload|<script)/i,
  },
  {
    name: 'Null Byte Injection',
    category: 'malware_payload',
    pattern: /\x00|%00/,
  },
  {
    name: 'Path Traversal Sequence',
    category: 'path_traversal',
    pattern: /(?:\.\.[\/\\]){2,}/,
  },
  {
    name: 'Shell Command Substitution',
    category: 'malware_payload',
    pattern: /\$\([^)]+\)|;\s*(?:rm\s+-rf|curl\s+http|wget\s+http|chmod\s+777)/i,
  },
];

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function recordAlert(
  category: SecurityAlertEntry['category'],
  detail: string,
  req: express.Request
) {
  const ip =
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : req.ip) || 'unknown';
  shieldState.recentAlerts.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ts: Date.now(),
    category,
    detail,
    path: req.originalUrl || req.path,
    ip: ip.replace(/::ffff:/g, ''),
  });
  if (shieldState.recentAlerts.length > 25) {
    shieldState.recentAlerts.length = 25;
  }
}

function inspectValueForThreats(
  value: unknown,
  depth = 0
): { signature: string; category: SecurityAlertEntry['category'] } | null {
  if (depth > 8 || value === null || value === undefined) return null;

  if (typeof value === 'string') {
    for (const sig of THREAT_SIGNATURES) {
      if (sig.pattern.test(value)) {
        return { signature: sig.name, category: sig.category };
      }
    }
    return null;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length && i < 200; i++) {
      const hit = inspectValueForThreats(value[i], depth + 1);
      if (hit) return hit;
    }
    return null;
  }

  if (typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(key)) {
        return {
          signature: `Prototype Pollution Key (${key})`,
          category: 'prototype_pollution',
        };
      }
      const keyHit = inspectValueForThreats(key, depth + 1);
      if (keyHit) return keyHit;
      const valHit = inspectValueForThreats(nested, depth + 1);
      if (valHit) return valHit;
    }
  }

  return null;
}

/**
 * Sets defensive browser security headers without breaking AI Studio iframe preview
 * or Firebase Google Sign-In popups.
 */
export function applySecurityHeaders(
  _req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), payment=(), usb=(), geolocation=(self)'
  );
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-XSS-Protection', '0');
  next();
}

/**
 * Active Request Malware & Injection Scanner for /api/* routes.
 */
export function scanAndSanitizeRequest(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  shieldState.scannedRequests += 1;

  // Check raw URL for traversal/null bytes
  const rawUrl = req.originalUrl || '';
  if (rawUrl.includes('\0') || /(?:\.\.[\/\\]){2,}/.test(rawUrl)) {
    shieldState.blockedThreats += 1;
    recordAlert('path_traversal', 'Path traversal blocked in request URI', req);
    res.status(400).json({ error: 'Request blocked by OZAAS Security Shield.' });
    return;
  }

  const queryThreat = inspectValueForThreats(req.query);
  if (queryThreat) {
    shieldState.blockedThreats += 1;
    recordAlert(queryThreat.category, `${queryThreat.signature} in query`, req);
    res.status(400).json({ error: 'Request blocked by OZAAS Security Shield.' });
    return;
  }

  const bodyThreat = inspectValueForThreats(req.body);
  if (bodyThreat) {
    shieldState.blockedThreats += 1;
    recordAlert(bodyThreat.category, `${bodyThreat.signature} in payload`, req);
    res.status(400).json({ error: 'Request blocked by OZAAS Security Shield.' });
    return;
  }

  next();
}

/**
 * Sliding-window IP rate limiter to stop brute-force login & API flood abuse.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  label: string;
}) {
  const buckets = new Map<string, number[]>();

  // Prune stale buckets periodically
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const active = timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, active);
      }
    }
  }, Math.max(30_000, options.windowMs));
  cleanupTimer.unref?.();

  return (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const rawIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'local';
    const key = `${options.label}:${rawIp}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;

    const history = (buckets.get(key) || []).filter((t) => t > cutoff);
    if (history.length >= options.maxRequests) {
      shieldState.rateLimitedRequests += 1;
      shieldState.blockedThreats += 1;
      recordAlert('rate_limit', `Rate limit exceeded (${options.label})`, req);
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }

    history.push(now);
    buckets.set(key, history);
    next();
  };
}

export function getSecurityShieldReport() {
  return {
    status: 'Active',
    uptimeSeconds: Math.floor((Date.now() - shieldState.startedAt) / 1000),
    scannedRequests: shieldState.scannedRequests,
    blockedThreats: shieldState.blockedThreats,
    rateLimitedRequests: shieldState.rateLimitedRequests,
    signatureRulesCount: THREAT_SIGNATURES.length + FORBIDDEN_KEYS.size,
    protections: [
      {
        name: 'Real-Time Payload & Malware Scanner',
        status: 'Active',
        detail: 'Inspects API payloads & query parameters against XSS, script injection, null bytes, and path traversal.',
      },
      {
        name: 'Magic-Byte Upload Antivirus Gate',
        status: 'Active',
        detail: 'Verifies JPEG/PNG/WEBP/GIF binary headers and blocks SVG/executable polyglot files on upload.',
      },
      {
        name: 'Brute-Force & API Flood Limiter',
        status: 'Active',
        detail: 'Sliding-window IP throttling on admin authentication endpoints and storefront API routes.',
      },
      {
        name: 'Prototype Pollution & Header Hardening',
        status: 'Active',
        detail: 'Blocks __proto__/constructor mutation and enforces nosniff, Referrer-Policy, and COOP headers.',
      },
      {
        name: 'Firestore Ownership & Fail-Closed Admin Auth',
        status: 'Active',
        detail: 'Timing-safe scrypt passcode verification, HMAC-SHA256 memory-only tokens, and strict user UID document rules.',
      },
    ],
    recentAlerts: shieldState.recentAlerts.slice(0, 10),
  };
}
