'use client';

import * as React from 'react';
import { m } from 'motion/react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SPRING_SNAPPY } from '@/components/motion/presets';
import { useThemePreference, type ThemePreference } from '../hooks/useThemePreference';

const OPTIONS: { value: ThemePreference; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Oscuro', Icon: Moon },
  { value: 'system', label: 'Sistema', Icon: Monitor },
];

/**
 * Three-way theme preference selector: Claro / Oscuro / Sistema.
 * Uses a spring-animated shared pill and persists via `next-themes`.
 */
export function ThemeToggle({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { theme, setTheme } = useThemePreference();
  const pillId = React.useId();

  return (
    <div
      role="radiogroup"
      aria-label="Tema visual"
      className={cn('inline-flex items-center gap-1 rounded-full border border-border/60 bg-surface-2 p-1', className)}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={compact ? label : undefined}
            title={compact ? label : undefined}
            onClick={() => setTheme(value)}
            className={cn(
              'relative inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full text-xs font-medium outline-none transition-colors focus-visible:shadow-focus motion-safe:active:scale-95',
              compact ? 'min-w-11 px-2' : 'px-3',
              active
                ? 'text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active && (
              <m.span
                layoutId={`theme-pill-${pillId}`}
                aria-hidden="true"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-full bg-primary shadow-sm"
              />
            )}
            <Icon className="relative z-10 size-3.5 shrink-0" />
            <span className={cn('relative z-10', compact && 'sr-only')}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
