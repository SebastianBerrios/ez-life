import React from 'react';
import { cn } from '@/lib/utils';

interface BrandMarkProps {
  className?: string;
}

/**
 * Geometric warm vector mark for ez-life (deep plum squircle, cream & pastel green
 * balance emblem) aligned with icon.tsx, apple-icon.tsx and public/icons/*.png.
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#241A2B]',
        className,
      )}
    >
      <svg className="size-6" viewBox="0 0 24 24" fill="none">
        <path
          d="M4.5 14.5C6.2 17.4 9.1 19 12.2 19C16.2 19 19.3 16.2 19.8 12.2"
          stroke="#8ED1A4"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="9.2" cy="9.2" r="2.5" fill="#FBF5EA" />
        <circle cx="16.4" cy="8.4" r="2.1" fill="#8ED1A4" />
      </svg>
    </span>
  );
}
