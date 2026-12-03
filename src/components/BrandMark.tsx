'use client';

import React from 'react';
import { m } from 'motion/react';
import { cn } from '@/lib/utils';
import { SPRING_GENTLE } from '@/components/motion/presets';

interface BrandMarkProps {
  className?: string;
  animated?: boolean;
}

/**
 * Geometric Botanical Sage vector mark for ez-life (deep forest squircle,
 * mineral white & pastel sage balance emblem) aligned with icon.tsx and PWA icons.
 */
export function BrandMark({ className, animated = false }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#14201A] ring-1 ring-white/10',
        className,
      )}
    >
      <svg className="size-6" viewBox="0 0 24 24" fill="none">
        {animated ? (
          <>
            <m.path
              d="M4.5 14.5C6.2 17.4 9.1 19 12.2 19C16.2 19 19.3 16.2 19.8 12.2"
              stroke="#82CEA6"
              strokeWidth="2.4"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ ...SPRING_GENTLE, duration: 0.65 }}
            />
            <m.circle
              cx="9.2"
              cy="9.2"
              r="2.5"
              fill="#F8FAF8"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...SPRING_GENTLE, delay: 0.12 }}
            />
            <m.circle
              cx="16.4"
              cy="8.4"
              r="2.1"
              fill="#82CEA6"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...SPRING_GENTLE, delay: 0.22 }}
            />
          </>
        ) : (
          <>
            <path
              d="M4.5 14.5C6.2 17.4 9.1 19 12.2 19C16.2 19 19.3 16.2 19.8 12.2"
              stroke="#82CEA6"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="9.2" cy="9.2" r="2.5" fill="#F8FAF8" />
            <circle cx="16.4" cy="8.4" r="2.1" fill="#82CEA6" />
          </>
        )}
      </svg>
    </span>
  );
}
