import React, { useEffect, useRef, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { isImagePreloaded } from '../utils/imagePreload';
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
  const safeImage = sanitizeMediaUrl(image);
  const [hasError, setHasError] = useState(false);
  const [renderedSrc, setRenderedSrc] = useState<string>(safeImage);
  const [isLoaded, setIsLoaded] = useState(() => isImagePreloaded(safeImage));
  const [switchSeq, setSwitchSeq] = useState(0);
  const renderedSrcRef = useRef<string>(safeImage);

  useEffect(() => {
    setHasError(false);

    if (!safeImage) {
      renderedSrcRef.current = '';
      setRenderedSrc('');
      setIsLoaded(false);
      return;
    }

    // Initial mount or identical image
    if (!renderedSrcRef.current || renderedSrcRef.current === safeImage) {
      renderedSrcRef.current = safeImage;
      setRenderedSrc(safeImage);
      setIsLoaded(isImagePreloaded(safeImage));
      return;
    }

    // Fast synchronous swap if already decoded in browser cache
    if (isImagePreloaded(safeImage)) {
      renderedSrcRef.current = safeImage;
      setRenderedSrc(safeImage);
      setIsLoaded(true);
      setSwitchSeq((s) => s + 1);
      return;
    }

    // Keep displaying current finish image until new finish image completes downloading/decoding,
    // then trigger bounce-from-bottom + flash at the exact frame new pixels are ready.
    let cancelled = false;
    const loader = new Image();
    loader.referrerPolicy = 'no-referrer';
    loader.decoding = 'async';

    const commitSwap = () => {
      if (cancelled) return;
      renderedSrcRef.current = safeImage;
      setRenderedSrc(safeImage);
      setIsLoaded(true);
      setSwitchSeq((s) => s + 1);
    };

    loader.onload = () => {
      if (typeof loader.decode === 'function') {
        loader.decode().then(commitSwap).catch(commitSwap);
      } else {
        commitSwap();
      }
    };
    loader.onerror = () => {
      if (cancelled) return;
      renderedSrcRef.current = safeImage;
      setRenderedSrc(safeImage);
      setHasError(true);
    };
    loader.src = safeImage;

    if (loader.complete && loader.naturalWidth > 0) {
      commitSwap();
    }

    return () => {
      cancelled = true;
    };
  }, [safeImage]);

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
            setIsLoaded(true);
          }
        }}
        key={isVariantSwitch ? `${renderedSrc}-${switchSeq}` : 'base-visual'}
        src={renderedSrc}
        alt={title}
        referrerPolicy="no-referrer"
        loading={priority || isVariantSwitch || isLoaded ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding={priority ? 'sync' : 'async'}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`h-full w-full ${fitClass} ${className} ${
          isVariantSwitch ? 'ozaas-variant-enter' : ''
        }`}
      />

      {/* Pure CSS GPU Camera Flash Burst + Specular Light Sweep synced with decoded finish switch */}
      {isVariantSwitch && (
        <>
          <div
            key={`flash-bloom-${switchSeq}`}
            aria-hidden="true"
            className="ozaas-flash-bloom pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.95)_0%,rgba(255,247,237,0.48)_42%,transparent_75%)]"
          />
          <div
            key={`flash-sweep-${switchSeq}`}
            aria-hidden="true"
            className="ozaas-flash-sweep pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 bg-gradient-to-r from-transparent via-white/85 to-transparent"
          />
        </>
      )}
    </div>
  );
};
