'use client';

import * as React from 'react';
import { m } from 'motion/react';
import { STAGGER_CONTAINER, STAGGER_ITEM } from './presets';

export function StaggerGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <m.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </m.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <m.div variants={STAGGER_ITEM} className={className}>
      {children}
    </m.div>
  );
}
