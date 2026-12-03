"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { m, useDragControls, type PanInfo } from "motion/react"
import { cn } from "@/lib/utils"
import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { SPRING_SMOOTH } from "@/components/motion/presets"
import { useIsDesktop } from "@/presentation/hooks/useMediaQuery"
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

const SheetCloseContext = React.createContext<(() => void) | null>(null)

/**
 * One component, two layouts: a full-width bottom sheet on mobile (with native
 * grabber & swipe-to-dismiss) that becomes a centered panel from `md` up.
 */
function Sheet({ onOpenChange, ...props }: DialogPrimitive.Root.Props) {
  const handleDismiss = React.useCallback(() => {
    onOpenChange?.(false, {
      reason: "close-press",
      event: new Event("swipe-dismiss"),
    } as Parameters<NonNullable<DialogPrimitive.Root.Props["onOpenChange"]>>[1])
  }, [onOpenChange])

  return (
    <SheetCloseContext.Provider value={onOpenChange ? handleDismiss : null}>
      <Dialog data-slot="sheet" onOpenChange={onOpenChange} {...props} />
    </SheetCloseContext.Provider>
  )
}

function SheetTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogTrigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogClose data-slot="sheet-close" {...props} />
}

function SheetContent({
  className,
  children,
  footer,
  side = "bottom",
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  /** Mobile placement. Only `bottom` exists today; the prop reserves the API. */
  side?: "bottom"
  showCloseButton?: boolean
  /** Optional sticky footer pinned to the bottom of the sheet within thumb reach. */
  footer?: React.ReactNode
}) {
  const isDesktop = useIsDesktop()
  const dragControls = useDragControls()
  const dismissSheet = React.useContext(SheetCloseContext)
  const closeButtonRef = React.useRef<HTMLButtonElement>(null)

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (isDesktop) return
    if (info.offset.y > 88 || info.velocity.y > 480) {
      if (dismissSheet) {
        dismissSheet()
      } else {
        closeButtonRef.current?.click()
      }
    }
  }

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-card border-t border-border/80 bg-popover text-sm text-popover-foreground shadow-dialog outline-none motion-safe:animate-sheet-in",
          "md:inset-auto md:top-1/2 md:left-1/2 md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2 md:motion-safe:animate-sheet-fade-in md:rounded-card md:border",
          className
        )}
        {...props}
      >
        <m.div
          drag={isDesktop ? false : "y"}
          dragControls={dragControls}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.05, bottom: 0.55 }}
          dragMomentum={false}
          onDragEnd={handleDragEnd}
          transition={SPRING_SMOOTH}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div
            aria-hidden="true"
            onPointerDown={(e) => {
              if (!isDesktop) dragControls.start(e)
            }}
            className="flex shrink-0 cursor-grab touch-none justify-center pt-2.5 pb-1 active:cursor-grabbing md:hidden"
          >
            <span className="h-1 w-9 rounded-full bg-border-strong/80" />
          </div>
          <div
            data-slot="sheet-body"
            className={cn(
              "grid gap-4 overflow-y-auto overscroll-contain p-4 pt-2 md:pt-4",
              !footer && "pb-[calc(1rem+env(safe-area-inset-bottom))]"
            )}
          >
            {children}
          </div>
          {footer !== undefined && (
            <div
              data-slot="sheet-sticky-footer"
              className="shrink-0 border-t border-border/70 bg-popover px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
            >
              {footer}
            </div>
          )}
        </m.div>
        {showCloseButton && (
          <DialogPrimitive.Close
            ref={closeButtonRef}
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-2 right-2"
                size="icon-sm"
              />
            }
          >
            <XIcon />
            <span className="sr-only">Cerrar</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1 pr-10", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "sticky bottom-0 -mx-4 -mb-4 mt-2 flex flex-col-reverse gap-2 border-t border-border/70 bg-popover px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogTitle
      data-slot="sheet-title"
      className={cn("text-headline-sm leading-6", className)}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogDescription
      data-slot="sheet-description"
      className={cn("text-body-md", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
}
