'use client';

import * as React from 'react';
import { domMax, LazyMotion, MotionConfig } from 'motion/react';

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domMax}>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}
