import React, { useState } from 'react';
import { OZAAS_SPLASH_EMBLEM_DATA_URL } from '../assets/ozaasSplashEmblem';

interface BrandLogoProps {
  variant?: 'header' | 'full' | 'light';
  className?: string;
}

const EMBLEM_SRC = OZAAS_SPLASH_EMBLEM_DATA_URL;

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const isAlwaysLight = variant === 'light';

  const wordColor = isAlwaysLight
    ? 'text-[#FAF9F6]'
    : 'text-[#0F3D3E] dark:text-[#FAF9F6]';
  const subColor = isAlwaysLight
    ? 'text-[#F59E0B]'
    : 'text-[#E05A36] dark:text-[#F59E0B]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap shrink-0 ${className}`}
    >
      {!imgFailed ? (
        <img
          src={EMBLEM_SRC}
          alt="OZAAS — Ideas Life"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`object-contain select-none transition-transform duration-200 ${
            variant === 'header' ? 'h-6 sm:h-8 w-auto' : 'h-9 sm:h-11 w-auto'
          }`}
        />
      ) : (
        <svg
          width={variant === 'header' ? 28 : 42}
          height={variant === 'header' ? 28 : 42}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className={`shrink-0 transition-colors duration-300 ${
            isAlwaysLight
              ? 'text-[#FAF9F6]'
              : 'text-[#0F3D3E] dark:text-[#FAF9F6]'
          }`}
        >
          <rect
            x="14"
            y="12"
            width="36"
            height="46"
            rx="6"
            stroke="currentColor"
            strokeWidth="2.8"
          />
          <rect
            x="25"
            y="6"
            width="14"
            height="6"
            rx="3"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M21 20v7c0 2 1.5 3.5 3 3.8V48"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 20v5.5c0 2 2 3.2 5 3.2s5-1.2 5-3.2V20M24 20v6.5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <rect x="29" y="24" width="7" height="24" rx="2" fill="#E05A36" />
          <rect x="30" y="20" width="5" height="3.5" rx="1" fill="currentColor" />
          <ellipse
            cx="42.5"
            cy="24.5"
            rx="3"
            ry="4.8"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <line
            x1="42.5"
            y1="29.5"
            x2="42.5"
            y2="48"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )}
      <span className="flex flex-col leading-none text-left">
        <span
          className={`font-display font-bold tracking-tight ${wordColor} ${
            variant === 'header' ? 'text-base sm:text-xl' : 'text-xl sm:text-2xl'
          }`}
        >
          OZAAS
        </span>
        <span
          className={`font-bold tracking-[0.2em] uppercase mt-0.5 ${subColor} ${
            variant === 'header' ? 'text-[7.5px] sm:text-[9px]' : 'text-[9px] sm:text-[10px]'
          }`}
        >
          IDEAS LIFE
        </span>
      </span>
    </span>
  );
};
