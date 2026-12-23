# Security Summary

Full codebase, dependency, and active defense audit conducted for **OZAAS (`ozaaspk.com`)** across `server.ts`, `server/`, `src/`, `firestore.rules`, and `public/`.

## Vulnerabilities Identified & Fixed

1. **Active Server-Side Malware, XSS & Prototype Pollution Scanning (`server/securityShield.ts` & `server.ts`)**
   - **Risk**: Uninspected query parameters and JSON payloads entering Express API endpoints could carry script tags, event handler attributes, `javascript:` URIs, null bytes, path traversal sequences, or `__proto__`/`constructor` keys.
   - **Fix**: Installed `scanAndSanitizeRequest` across all `/api/*` routes, recursively inspecting incoming query parameters and request bodies against threat signatures and rejecting hostile payloads with HTTP `400`.

2. **Brute-Force Authentication & API Flood Protection (`server/securityShield.ts` & `server.ts`)**
   - **Risk**: Admin authentication endpoints (`/api/admin/login`, `/api/admin/setup`, `/api/admin/google-login`, `/api/admin/set-passcode`) and public API endpoints lacked per-IP sliding-window throttling.
   - **Fix**: Installed `createRateLimiter` enforcing `30 req / 5 min` on admin authentication endpoints and `180 req / min` across `/api/*`, returning HTTP `429` when thresholds are exceeded.

3. **Insecure File Upload & Dynamic Media URL Validation (`src/utils/security.ts`, `src/utils/formatters.ts`, `src/components/ProductVisual.tsx`, `src/components/AdminDashboard.tsx`)**
   - **Risk**: Arbitrary file uploads could bypass client checks using spoofed extensions or embedded polyglot HTML/SVG/script content, and untrusted image URLs could contain `javascript:` or `data:text/html` schemes.
   - **Fix**: Added `validateSafeImageFile()` checking extension, MIME allowlist, 5 MB cap, JPEG/PNG/WEBP/GIF binary magic bytes, and leading-byte script marker probing (`<script`, `<?php`, `<svg`, `javascript:`), paired with `sanitizeMediaUrl()` inside `ProductVisual` and product save handlers.

4. **Missing Defensive HTTP Headers (`server.ts`, `server/securityShield.ts`)**
   - **Fix**: Disabled `X-Powered-By` and added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy: same-origin-allow-popups` (preserving Firebase Google popup login and iframe preview compatibility).

5. **Client Checkout & Contact Input Hygiene (`src/components/CartDrawer.tsx`, `src/components/PolicyPagesView.tsx`)**
   - **Fix**: Applied `sanitizeUserText()` to strip ASCII control characters, angle brackets, and enforce field length bounds before local state persistence or Firestore writes.

6. **Audit Notes & Verification**
   - Sink scan confirmed zero occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval(`, `new Function`, or shell execution (`exec`/`spawn`) across `src/` and `server/`.
   - Admin HMAC tokens remain strictly in React memory (`AdminDashboard.tsx`) and are never persisted to `localStorage` or `sessionStorage`.
   - `firestore.rules` enforces authenticated UID ownership checks (`users/{userId}`, `users/{userId}/orders/{orderId}`) with default deny-all fallback.

## PoC Verification

### 1. Server Payload & Script Injection Scanner (`scanAndSanitizeRequest`)
- **Preconditions**: Running Express server (`npm run dev` on port `3000`).
- **Action / Request**:
  ```bash
  curl -s -o /dev/null -w "%{http_code}" -X POST http://127.0.0.1:3000/api/analytics/track \
    -H "Content-Type: application/json" \
    -d '{"type":"click","detail":"<script>alert(1)</script>"}'
  ```
- **Result**: Rejected with HTTP `400` (`{"error":"Request blocked by OZAAS Security Shield."}`) and incremented `blockedThreats` in `/api/admin/security-status`.

### 2. Prototype Pollution Guard (`scanAndSanitizeRequest`)
- **Action / Request**: Sending a JSON object containing `__proto__` or `constructor` keys to any `/api/*` endpoint.
- **Result**: Detected by `FORBIDDEN_KEYS` traversal and rejected with HTTP `400`.

### 3. Magic-Byte Upload Antivirus Gate (`validateSafeImageFile`)
- **Action**: Selecting a renamed text/HTML/SVG file (`payload.png` containing `<svg onload=alert(1)>`) in the Admin Dashboard image uploader (`handleFileUpload`).
- **Result**: `validateSafeImageFile()` inspects the first 1,024 bytes, detects signature mismatch + `<svg` probe, aborts processing prior to canvas decoding, and displays an alert in the product editor modal.

### 4. Admin Passcode & Flood Rate Limiting (`createRateLimiter`)
- **Action**: Sending >30 rapid POST requests within 5 minutes to `/api/admin/login` from the same IP.
- **Result**: Requests beyond the limit are blocked with HTTP `429` (`Too many requests. Please wait a moment and try again.`).
