import { OZAAS_WHATSAPP_NUMBER } from '../data/initialCatalog';
import { validateSafeImageFile } from './security';

export function formatPkr(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatPkrNoBreak(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs.\u00A0${safe.toLocaleString('en-PK')}`;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${OZAAS_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export async function compressImageFile(
  file: File,
  options?: { maxDim?: number; quality?: number; preferWebP?: boolean }
): Promise<string> {
  await validateSafeImageFile(file);

  const maxDim = options?.maxDim ?? 960;
  const quality = options?.quality ?? 0.84;
  const preferWebP = options?.preferWebP ?? false;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () =>
        reject(new Error('Invalid or corrupted image file contents.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.fillStyle = '#FAF9F6';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        if (preferWebP) {
          const webpUrl = canvas.toDataURL('image/webp', quality);
          if (webpUrl.startsWith('data:image/webp')) {
            resolve(webpUrl);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export async function compressReviewPhotoFile(file: File): Promise<string> {
  return compressImageFile(file, {
    maxDim: 800,
    quality: 0.78,
    preferWebP: true,
  });
}

