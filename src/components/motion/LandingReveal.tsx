'use client';

import * as React from 'react';
import { m } from 'motion/react';
import { SPRING_SMOOTH } from './presets';

interface LandingRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function LandingReveal({ children, className, delay = 0 }: LandingRevealProps) {
  return (
    <m.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ ...SPRING_SMOOTH, delay }}
      className={className}
    >
      {children}
    </m.div>
  );
}
