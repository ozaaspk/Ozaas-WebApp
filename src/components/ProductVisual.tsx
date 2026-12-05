import React, { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface ProductVisualProps {
  image: string;
  title: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  image,
  title,
  className = '',
  fit = 'contain',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [image]);

  if (!image || hasError) {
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

  return (
    <img
      src={image}
      alt={title}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={`h-full w-full ${
        fit === 'contain'
          ? 'object-contain p-2 sm:p-3 mix-blend-multiply'
          : 'object-cover'
      } ${className}`}
    />
  );
};
