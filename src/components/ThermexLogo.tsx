import React from 'react';

interface ThermexLogoProps {
  variant?: 'full' | 'compact' | 'badge';
  className?: string;
}

export const ThermexLogo: React.FC<ThermexLogoProps> = ({
  variant = 'full',
  className = '',
}) => {
  if (variant === 'badge') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 select-none ${className}`}
        aria-label="Thermex"
      >
        <svg
          viewBox="0 0 184 50"
          className="h-5 w-auto"
          role="img"
          aria-label="Thermex trademark logo"
        >
          {/* Blue upper interlocking swoosh */}
          <path
            d="M 140 20 A 13 13 0 0 1 163 13"
            fill="none"
            stroke="#2C4D9E"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          {/* Orange-red lower interlocking swoosh */}
          <path
            d="M 164 15 A 13 13 0 0 1 153 33"
            fill="none"
            stroke="#F04E23"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <text
            x="2"
            y="38"
            fill="currentColor"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            fontWeight="800"
            fontSize="31"
            letterSpacing="-1.2"
          >
            Thermex
          </text>
          <text
            x="167"
            y="13"
            fill="currentColor"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            fontWeight="700"
            fontSize="7"
          >
            TM
          </text>
        </svg>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center select-none ${className}`}
      aria-label="Thermex Household Products"
    >
      <svg
        viewBox="0 0 250 70"
        className={variant === 'compact' ? 'h-9 w-auto' : 'h-12 sm:h-14 w-auto'}
        role="img"
        aria-label="Thermex Innovating Life Experiences Logo"
      >
        {/* Blue upper swoosh */}
        <path
          d="M 190 22 A 16 16 0 0 1 217 14"
          fill="none"
          stroke="#2C4D9E"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        {/* Burnt-orange right/lower swoosh */}
        <path
          d="M 218 16 A 16 16 0 0 1 205 38"
          fill="none"
          stroke="#F04E23"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        {/* TM superscript */}
        <text
          x="222"
          y="13"
          fill="currentColor"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="700"
          fontSize="8.5"
        >
          TM
        </text>
        {/* Main Thermex wordmark */}
        <text
          x="2"
          y="42"
          fill="currentColor"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="800"
          fontSize="41"
          letterSpacing="-1.4"
        >
          Thermex
        </text>
        {/* Tagline */}
        <text
          x="88"
          y="53"
          fill="currentColor"
          fillOpacity="0.82"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="600"
          fontStyle="italic"
          fontSize="9.5"
        >
          innovating life experiences
        </text>
        {/* HOUSEHOLD PRODUCTS Capsule Bar + Rule */}
        <rect
          x="2"
          y="58"
          width="82"
          height="10.5"
          rx="3"
          fill="#2C4D9E"
        />
        <text
          x="43"
          y="65.7"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="700"
          fontSize="6.4"
          letterSpacing="0.4"
        >
          HOUSEHOLD PRODUCTS
        </text>
        <rect
          x="84"
          y="62"
          width="148"
          height="2.6"
          rx="1.3"
          fill="#F04E23"
        />
      </svg>
    </span>
  );
};
