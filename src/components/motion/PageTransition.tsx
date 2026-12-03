'use client';

import * as React from 'react';
import { m } from 'motion/react';
import { SPRING_SMOOTH } from './presets';

interface PageTransitionProps {
  routeKey: string;
  children: React.ReactNode;
  className?: string;
}

export function PageTransition({ routeKey, children, className }: PageTransitionProps) {
  return (
    <m.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SMOOTH}
      className={className}
    >
      {children}
    </m.div>
  );
}
