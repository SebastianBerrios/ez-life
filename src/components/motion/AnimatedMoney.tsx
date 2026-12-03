'use client';

import * as React from 'react';
import { MotionGlobalConfig, useReducedMotion, useSpring } from 'motion/react';
import { formatMoney } from '@/core/use-cases/formatMoney';
import { cn } from '@/lib/utils';

interface AnimatedMoneyProps {
  cents: number;
  hidden?: boolean;
  maskedText?: string;
  className?: string;
  'data-testid'?: string;
}

/**
 * Visually interpolates integer-cent amounts using a spring without ever storing
 * monetary values as floats in domain state (Constitution Principle VIII).
 * Initial render always displays the exact `cents` value immediately.
 */
export function AnimatedMoney({
  cents,
  hidden = false,
  maskedText = 'S/ ••••',
  className,
  'data-testid': testId,
}: AnimatedMoneyProps) {
  const prefersReduced = useReducedMotion();
  const skipMotion = Boolean(prefersReduced || MotionGlobalConfig.skipAnimations);
  const spring = useSpring(cents, { stiffness: 220, damping: 28, mass: 0.8 });
  const [displayCents, setDisplayCents] = React.useState(cents);

  React.useEffect(() => {
    if (skipMotion) {
      spring.jump(cents);
      setDisplayCents(cents);
      return;
    }
    spring.set(cents);
  }, [cents, skipMotion, spring]);

  React.useEffect(() => {
    const unsubscribe = spring.on('change', (latest) => {
      const rounded = Math.round(latest);
      setDisplayCents((prev) => (prev === rounded ? prev : rounded));
    });
    return unsubscribe;
  }, [spring]);

  const text = hidden ? maskedText : formatMoney(skipMotion ? cents : displayCents);

  return (
    <span
      data-testid={testId}
      className={cn('inline-block tabular-nums transition-opacity duration-150', className)}
    >
      {text}
    </span>
  );
}
