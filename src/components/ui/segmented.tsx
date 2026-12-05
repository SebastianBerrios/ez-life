"use client"

import * as React from "react"
import { m } from "motion/react"
import { cn } from "@/lib/utils"
import { SPRING_SNAPPY } from "@/components/motion/presets"

export interface SegmentedOption {
  value: string
  label: React.ReactNode
  icon?: React.ReactNode
  count?: number
  disabled?: boolean
}

export interface SegmentedProps {
  value: string
  onValueChange: (value: string) => void
  options: SegmentedOption[]
  /** Accessible name of the tablist (required). */
  ariaLabel: string
  /** `md` keeps the 44px touch target; `sm` is the compact variant. */
  size?: "sm" | "md"
  /** Deprecated compatibility prop (no longer changes typography). */
  mono?: boolean
  /** Stretch the options to fill the container. */
  fullWidth?: boolean
  /** On narrow mobile viewports (< sm), stack icon above label across equal-width columns. */
  mobileStacked?: boolean
  /** Enables `id` / `aria-controls` wiring with `SegmentedPanel`. */
  idPrefix?: string
  className?: string
}

/**
 * Segmented control / tabs with roving tabindex and a spring-animated shared pill.
 * Arrow keys, Home and End move focus and select (automatic activation); disabled options are skipped.
 */
function Segmented({
  value,
  onValueChange,
  options,
  ariaLabel,
  size = "md",
  fullWidth = false,
  mobileStacked = false,
  idPrefix,
  className,
}: SegmentedProps) {
  const refs = React.useRef<Record<string, HTMLButtonElement | null>>({})
  const pillId = React.useId()

  const enabled = options.filter((option) => !option.disabled)

  const moveTo = (target: SegmentedOption | undefined) => {
    if (!target) return
    onValueChange(target.value)
    refs.current[target.value]?.focus()
  }

  const handleKeyDown = (event: React.KeyboardEvent, current: SegmentedOption) => {
    const index = enabled.findIndex((option) => option.value === current.value)
    if (index === -1) return
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault()
        moveTo(enabled[(index + 1) % enabled.length])
        break
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault()
        moveTo(enabled[(index - 1 + enabled.length) % enabled.length])
        break
      case "Home":
        event.preventDefault()
        moveTo(enabled[0])
        break
      case "End":
        event.preventDefault()
        moveTo(enabled[enabled.length - 1])
        break
    }
  }

  const hasSelection = options.some((option) => option.value === value && !option.disabled)

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-slot="segmented"
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-border/60 bg-surface-2 p-1",
        mobileStacked
          ? "grid w-full grid-flow-col auto-cols-fr gap-0.5 overflow-visible rounded-2xl p-1 sm:flex sm:w-full sm:gap-1 sm:overflow-x-auto sm:rounded-full"
          : fullWidth && "flex w-full",
        className
      )}
    >
      {options.map((option, index) => {
        const selected = option.value === value
        // Roving tabindex: the selected tab, or the first enabled one when nothing matches.
        const focusable = hasSelection ? selected : option.value === enabled[0]?.value
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[option.value] = node
            }}
            type="button"
            role="tab"
            id={idPrefix ? `${idPrefix}-tab-${option.value}` : undefined}
            aria-selected={selected}
            aria-controls={idPrefix ? `${idPrefix}-panel-${option.value}` : undefined}
            tabIndex={focusable ? 0 : -1}
            disabled={option.disabled}
            data-state={selected ? "active" : "inactive"}
            data-index={index}
            onClick={() => onValueChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, option)}
            className={cn(
              "relative inline-flex items-center justify-center border border-transparent font-medium whitespace-nowrap transition-colors outline-none focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50 motion-safe:active:scale-[0.98]",
              mobileStacked
                ? cn(
                    "min-w-0 min-h-12 rounded-xl px-1 py-1.5 sm:flex-[1_0_auto] sm:rounded-full sm:px-3.5 sm:py-0",
                    size === "sm" ? "sm:h-9 sm:min-h-9" : "sm:h-11 sm:min-h-11"
                  )
                : cn(
                    "rounded-full px-3.5 text-body-md",
                    size === "sm" ? "h-9 min-h-9" : "h-11",
                    fullWidth ? "flex-[1_0_auto]" : "shrink-0"
                  ),
              selected
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {selected && (
              <m.span
                layoutId={`segmented-pill-${pillId}`}
                aria-hidden="true"
                transition={SPRING_SNAPPY}
                className={cn(
                  "absolute inset-0 border border-border/70 bg-card shadow-sm dark:border-border",
                  mobileStacked ? "rounded-xl sm:rounded-full" : "rounded-full"
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 inline-flex items-center [&_svg]:size-4 [&_svg]:shrink-0",
                mobileStacked
                  ? "max-w-full flex-col justify-center gap-0.5 text-label-xs sm:flex-row sm:gap-1.5 sm:text-body-md"
                  : "gap-1.5"
              )}
            >
              {option.icon}
              <span className={cn(mobileStacked && "max-w-full truncate")}>{option.label}</span>
              {option.count !== undefined && (
                <span className="text-xs tabular-nums text-muted-foreground">
                  {option.count}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export interface SegmentedPanelProps extends React.ComponentProps<"div"> {
  /** Same `idPrefix` given to `Segmented`. */
  idPrefix: string
  /** The option value this panel belongs to. */
  value: string
  /** The currently selected value; the panel renders only when it matches. */
  current: string
}

/** Optional tabpanel wired to `Segmented` through `idPrefix`. */
function SegmentedPanel({
  idPrefix,
  value,
  current,
  className,
  children,
  ...props
}: SegmentedPanelProps) {
  if (value !== current) return null
  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-panel-${value}`}
      aria-labelledby={`${idPrefix}-tab-${value}`}
      data-slot="segmented-panel"
      tabIndex={0}
      className={cn("outline-none focus-visible:shadow-focus", className)}
      {...props}
    >
      {children}
    </div>
  )
}

export { Segmented, SegmentedPanel }
