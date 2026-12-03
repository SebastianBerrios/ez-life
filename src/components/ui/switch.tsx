"use client"

import * as React from "react"
import { m } from "motion/react"
import { cn } from "@/lib/utils"
import { SPRING_SNAPPY } from "@/components/motion/presets"

export interface SwitchProps
  extends Omit<React.ComponentProps<"button">, "onChange" | "role" | "type"> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

/**
 * Accessible toggle with spring-animated thumb. The button is the 44px hit area;
 * the visible track is smaller. Space/Enter toggle through the native button click.
 */
const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, onCheckedChange, className, disabled, onClick, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      data-slot="switch"
      data-state={checked ? "checked" : "unchecked"}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) onCheckedChange(!checked)
      }}
      className={cn(
        "group/switch inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-6 w-10 items-center rounded-full border p-0.5 transition-colors duration-200",
          checked
            ? "justify-end border-primary bg-primary"
            : "justify-start border-border-strong bg-surface-3"
        )}
      >
        <m.span
          layout
          transition={SPRING_SNAPPY}
          className={cn(
            "size-4 rounded-full shadow-xs transition-colors",
            checked
              ? "bg-primary-foreground"
              : "bg-muted-foreground"
          )}
        />
      </span>
    </button>
  )
})

export { Switch }
