import React, { useEffect, useRef, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import {
  isImagePreloaded,
  markImageLoaded,
  toFastMediaUrl,
} from '../utils/imagePreload';
import { sanitizeMediaUrl } from '../utils/security';

interface ProductVisualProps {
  image: string;
  title: string;
  className?: string;
  fit?: 'cover' | 'contain';
  priority?: boolean;
  animateTransition?: boolean;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  image,
  title,
  className = '',
  fit = 'contain',
  priority = false,
  animateTransition = true,
}) => {
  const safeOriginal = sanitizeMediaUrl(image);
  const fastImage = toFastMediaUrl(safeOriginal);
  const [hasError, setHasError] = useState(false);
  const [renderedSrc, setRenderedSrc] = useState<string>(fastImage);
  const [isLoaded, setIsLoaded] = useState(() => isImagePreloaded(fastImage));
  const [switchSeq, setSwitchSeq] = useState(0);
  const renderedSrcRef = useRef<string>(fastImage);
  const triedFallbackRef = useRef<string>('');

  useEffect(() => {
    setHasError(false);

    if (!fastImage) {
      renderedSrcRef.current = '';
      setRenderedSrc('');
      setIsLoaded(false);
      return;
    }

    // Initial mount or identical image
    if (!renderedSrcRef.current || renderedSrcRef.current === fastImage) {
      renderedSrcRef.current = fastImage;
      setRenderedSrc(fastImage);
      setIsLoaded(isImagePreloaded(fastImage));
      return;
    }

    // Fast synchronous swap if already cached
    if (isImagePreloaded(fastImage)) {
      renderedSrcRef.current = fastImage;
      setRenderedSrc(fastImage);
      setIsLoaded(true);
      setSwitchSeq((s) => s + 1);
      return;
    }

    // Load new variant finish immediately without redundant double-decode stalls
    let cancelled = false;
    const loader = new Image();
    loader.referrerPolicy = 'no-referrer';
    loader.decoding = 'async';

    const commitSwap = (url: string) => {
      if (cancelled) return;
      markImageLoaded(url);
      renderedSrcRef.current = url;
      setRenderedSrc(url);
      setIsLoaded(true);
      setSwitchSeq((s) => s + 1);
    };

    loader.onload = () => commitSwap(fastImage);
    loader.onerror = () => {
      if (cancelled) return;
      if (fastImage !== safeOriginal && safeOriginal) {
        renderedSrcRef.current = safeOriginal;
        setRenderedSrc(safeOriginal);
        setSwitchSeq((s) => s + 1);
        return;
      }
      renderedSrcRef.current = fastImage;
      setRenderedSrc(fastImage);
      setHasError(true);
    };
    loader.src = fastImage;

    if (loader.complete && loader.naturalWidth > 0) {
      commitSwap(fastImage);
    }

    return () => {
      cancelled = true;
    };
  }, [fastImage, safeOriginal]);

  if (!renderedSrc || hasError) {
    return (
      <div
        className={`relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F4F1EA] to-[#EAE5D9] dark:from-[#123031] dark:to-[#0B2021] p-4 text-center ${className}`}
      >
        <UtensilsCrossed className="h-8 w-8 text-[#0F3D3E]/40 dark:text-[#FAF9F6]/40" />
        <span className="mt-2 line-clamp-2 text-xs font-medium text-[#0F3D3E]/70 dark:text-[#FAF9F6]/70">
          {title}
        </span>
      </div>
    );
  }

  const fitClass =
    fit === 'contain'
      ? 'object-contain p-2 sm:p-3 mix-blend-multiply'
      : 'object-cover';

  const isVariantSwitch = animateTransition && switchSeq > 0;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-xl bg-[#EAE5D9]/50 animate-pulse"
        />
      )}

      <img
        ref={(el) => {
          if (el && el.complete && el.naturalWidth > 0 && !isLoaded) {
            markImageLoaded(renderedSrc);
            setIsLoaded(true);
          }
        }}
        src={renderedSrc}
        alt={title}
        referrerPolicy="no-referrer"
        loading={priority || isVariantSwitch || isLoaded ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => {
          markImageLoaded(renderedSrc);
          setIsLoaded(true);
        }}
        onError={() => {
          // One-shot fallback to original JPG if `.jpg.webp` fails on a legacy browser
          if (
            renderedSrc === fastImage &&
            fastImage !== safeOriginal &&
            safeOriginal &&
            triedFallbackRef.current !== safeOriginal
          ) {
            triedFallbackRef.current = safeOriginal;
            renderedSrcRef.current = safeOriginal;
            setRenderedSrc(safeOriginal);
            return;
          }
          setHasError(true);
        }}
        className={`h-full w-full ${fitClass} ${className} ${
          isVariantSwitch ? 'ozaas-variant-enter' : ''
        }`}
      />

      {/* Lightweight GPU flash sweep synced with swapped color finish */}
      {isVariantSwitch && (
        <>
          <div
            key={`flash-bloom-${switchSeq}`}
            aria-hidden="true"
            className="ozaas-flash-bloom pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.88)_0%,rgba(255,247,237,0.4)_42%,transparent_75%)]"
          />
          <div
            key={`flash-sweep-${switchSeq}`}
            aria-hidden="true"
            className="ozaas-flash-sweep pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent"
          />
        </>
      )}
    </div>
  );
};
