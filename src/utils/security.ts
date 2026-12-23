const SAFE_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const SAFE_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates an uploaded image file against MIME allowlist, file extension,
 * size limit, magic-byte file signature, and embedded script payloads.
 */
export async function validateSafeImageFile(file: File): Promise<void> {
  if (!file || typeof file.size !== 'number') {
    throw new Error('No file selected.');
  }
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image size must be between 1 byte and 5 MB.');
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!SAFE_IMAGE_EXTENSIONS.has(ext)) {
    throw new Error(
      'Only JPG, PNG, WEBP, or GIF photos are permitted. SVG and executable files are blocked.'
    );
  }

  if (file.type && !SAFE_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Unsupported or unsafe image MIME type.');
  }

  const headerSlice = file.slice(0, 1024);
  const buffer = await headerSlice.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const isJpeg =
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  const isPng =
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  const isGif =
    bytes.length >= 4 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38;
  const isWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (!isJpeg && !isPng && !isGif && !isWebp) {
    throw new Error(
      'File signature mismatch: blocked disguised or corrupted file.'
    );
  }

  // Scan leading bytes for embedded script/PHP polyglot markers
  const asciiProbe = new TextDecoder('latin1').decode(bytes).toLowerCase();
  if (
    asciiProbe.includes('<script') ||
    asciiProbe.includes('<?php') ||
    asciiProbe.includes('<svg') ||
    asciiProbe.includes('javascript:')
  ) {
    throw new Error(
      'Potentially malicious code detected inside uploaded file header.'
    );
  }
}

/**
 * Allows only safe relative asset paths, https URLs, local dev http URLs,
 * and safe raster data URIs. Rejects javascript:, vbscript:, HTML, or SVG data URIs.
 */
export function sanitizeMediaUrl(url: string | undefined | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Block control chars & protocol-relative spoofs
  if (/[\x00-\x1F\x7F]/.test(trimmed) || trimmed.startsWith('//')) {
    return '';
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

/**
 * Strips dangerous ASCII control chars and normalizes length on user text inputs.
 */
export function sanitizeUserText(input: string, maxLength = 500): string {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}
