'use client';

import React, { useState } from 'react';
import { m } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCycleLabel } from '../../core/use-cases/calendar';
import { SPRING_SNAPPY } from '@/components/motion/presets';
import { cn } from '@/lib/utils';

interface Props {
  refDate: Date;
  onPrevious: () => void;
  onNext: () => void;
  className?: string;
}

const CHEVRON_CLASS =
  'flex size-11 items-center justify-center rounded-lg text-muted-foreground outline-none transition-all duration-150 hover:bg-surface-3 hover:text-foreground focus-visible:shadow-focus motion-safe:active:scale-95';

/** Shared month selector with directional micro-slide on cycle change. */
export default function MonthSelector({ refDate, onPrevious, onNext, className }: Props) {
  const [direction, setDirection] = useState<1 | -1>(1);
  const label = formatCycleLabel(refDate);

  return (
    <div className={cn('flex items-center overflow-hidden', className)}>
      <button
        type="button"
        onClick={() => {
          setDirection(-1);
          onPrevious();
        }}
        aria-label="Mes anterior"
        className={CHEVRON_CLASS}
      >
        <ChevronLeft className="size-4" />
      </button>
      <m.span
        key={label}
        initial={{ opacity: 0, x: direction * 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={SPRING_SNAPPY}
        className="min-w-[6.5rem] text-center font-heading text-label-sm tabular-nums text-foreground"
        aria-live="polite"
      >
        {label}
      </m.span>
      <button
        type="button"
        onClick={() => {
          setDirection(1);
          onNext();
        }}
        aria-label="Mes siguiente"
        className={CHEVRON_CLASS}
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
