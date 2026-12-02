import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  title?: string;
  subtitle?: string;
  size?: 'sm' | 'md';
}

/**
 * Custom architectural floorplan / corner-aperture brand mark.
 * Replaces generic AI <Sparkles /> icons with an intentional geometric identity.
 */
export default function BrandLogo({
  variant = 'light',
  title = 'SparklePro',
  subtitle,
  size = 'md',
}: BrandLogoProps) {
  const isLight = variant === 'light';
  const boxSize = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-9 h-9 rounded-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${boxSize} relative flex items-center justify-center shrink-0 transition-colors ${
          isLight
            ? 'bg-[#17382B] text-[#F8F7F3] shadow-xs ring-1 ring-[#17382B]/15'
            : 'bg-zinc-900 text-zinc-100 ring-1 ring-zinc-700/80'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={size === 'sm' ? 'w-4 h-4' : 'w-[19px] h-[19px]'}
          aria-hidden="true"
        >
          {/* Outer architectural plan frame */}
          <path
            d="M4.5 6.5C4.5 5.39543 5.39543 4.5 6.5 4.5H13.5V11.5H4.5V6.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M10.5 12.5H19.5V17.5C19.5 18.6046 18.6046 19.5 17.5 19.5H10.5V12.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          {/* Accent brass / emerald calibration corner */}
          <rect
            x="15.25"
            y="4.5"
            width="4.25"
            height="4.25"
            rx="1"
            fill={isLight ? '#D4A373' : '#34D399'}
          />
          <circle
            cx="6.75"
            cy="17.25"
            r="1.75"
            fill={isLight ? '#D4A373' : '#34D399'}
          />
        </svg>
      </div>

      <div className="leading-tight">
        <div className="flex items-center gap-2">
          <span
            className={`font-semibold tracking-tight ${
              size === 'sm' ? 'text-sm' : 'text-[15px] sm:text-base'
            } ${isLight ? 'text-[#151614]' : 'text-zinc-100'}`}
          >
            {title}
          </span>
          {subtitle && (
            <span
              className={`hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider ${
                isLight
                  ? 'bg-[#ECEAE2] text-[#57564F] border border-[#DDDAD0]'
                  : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
