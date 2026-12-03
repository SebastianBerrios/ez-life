'use client';

import * as React from 'react';
import { m } from 'motion/react';
import { SPRING_SNAPPY } from './presets';

export function MotionCheckIcon({ done }: { done: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <m.path
        d="M5 12.5l4.2 4.3L19 7"
        initial={false}
        animate={{
          pathLength: done ? 1 : 0.9,
          opacity: done ? 1 : 0.95,
          scale: done ? [0.85, 1.08, 1] : 1,
        }}
        transition={SPRING_SNAPPY}
      />
    </svg>
  );
}
