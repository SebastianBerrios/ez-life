'use client';

import React from 'react';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/panel';
import { Skeleton } from '@/components/ui/skeleton';

/** Geometry-matched skeleton for Resumen (`Dashboard`). */
export function DashboardSkeleton() {
  return (
    <div
      className="mx-auto min-h-[100dvh] w-full max-w-[720px] space-y-4 md:space-y-5"
      aria-busy="true"
      data-testid="dashboard-loading"
    >
      <span className="sr-only" role="status">Cargando tu resumen…</span>

      {/* 1. BalanceHero */}
      <Panel className="gap-3 p-5 md:p-6">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="size-9 rounded-full" />
        </div>
        <Skeleton className="h-11 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </Panel>

      {/* 2. PendingRegistrations */}
      <Panel className="gap-3 p-5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-6" />
        </div>
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-14 w-full rounded-2xl" />
      </Panel>

      {/* 3. AccountsAndDebts (stacked on mobile, 2 columns on desktop) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Panel className="gap-3 p-5">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </Panel>
        <Panel className="gap-3 p-5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </Panel>
      </div>

      {/* 4. CompactRule */}
      <Panel className="gap-3 p-5">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-2.5 w-full rounded-full" />
        <div className="flex gap-2">
          <Skeleton className="h-7 w-24 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
      </Panel>

      {/* 5. PrimaryGoal */}
      <Panel className="gap-3 p-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-2.5 w-full rounded-full" />
        <Skeleton className="h-4 w-48" />
      </Panel>
    </div>
  );
}

/** Skeleton for Finanzas -> Movimientos (`MovementList`). */
export function FinancesMovementsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Panel className="gap-2 p-5">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-4 w-56 max-w-full" />
      </Panel>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-9 w-16 rounded-full" />
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-20" />
        {Array.from({ length: 4 }, (_, idx) => (
          <div key={idx} className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-card">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-40 max-w-full" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-4 w-20 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Skeleton for Finanzas -> Regla 50/30/20 (`RuleSection`). */
export function RuleSectionSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Panel className="gap-2 p-5">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-11 w-24" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </Panel>
      <div className="flex flex-col gap-3">
        {Array.from({ length: 3 }, (_, idx) => (
          <Panel key={idx} className="gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-6 w-36 rounded-full" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-5 w-52 max-w-full" />
            <Skeleton className="h-2.5 w-full rounded-full" />
          </Panel>
        ))}
      </div>
    </div>
  );
}

/** Skeleton for Finanzas -> Préstamos (`LoansSection`). */
export function LoansSectionSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Panel className="gap-3 p-5">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-36 rounded-full" />
        </div>
      </Panel>
      <ListRowsSkeleton rows={2} />
    </div>
  );
}

/** Skeleton for `FinancesScreen` dynamic chunk fallback. */
export function FinancesScreenSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-8 w-28" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="size-9 rounded-full" />
        </div>
      </div>
      <Skeleton className="h-11 w-full rounded-full" />
      <FinancesMovementsSkeleton />
    </div>
  );
}

/** Skeleton for Control y hábitos (`ControlPage`). */
export function ControlSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" data-testid="control-loading">
      <span className="sr-only" role="status">Cargando tu panel de control…</span>
      {/* Score header */}
      <Panel className="flex-row items-center justify-between gap-4 p-5">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-36" />
        </div>
        <Skeleton className="size-16 shrink-0 rounded-full" />
      </Panel>

      {/* TodayFocusCard */}
      <Panel className="gap-3 p-5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-12 w-full rounded-2xl" />
        <Skeleton className="h-12 w-full rounded-2xl" />
      </Panel>

      {/* Segmented bar */}
      <Skeleton className="h-11 w-full rounded-full" />

      {/* Active panel cards */}
      <Panel className="gap-3 p-5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
      </Panel>
    </div>
  );
}

/** Skeleton for `HabitDashboard` chart & streak cards. */
export function HabitDashboardSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      <div className="flex justify-end gap-2">
        <Skeleton className="h-11 w-16 rounded-lg" />
        <Skeleton className="h-11 w-16 rounded-lg" />
        <Skeleton className="h-11 w-16 rounded-lg" />
      </div>
      {Array.from({ length: 2 }, (_, idx) => (
        <div key={idx} className="space-y-3 rounded-lg bg-surface-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-3.5 w-48" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton for `TaskDashboard` bar chart & task rows. */
export function TaskDashboardSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      <div className="space-y-3 rounded-lg bg-surface-2 p-4">
        <div className="flex flex-wrap justify-between gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 3 }, (_, idx) => (
          <Skeleton key={idx} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

/** Skeleton for `GoalDashboard` progress cards. */
export function GoalDashboardSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true">
      {Array.from({ length: 3 }, (_, idx) => (
        <div key={idx} className="space-y-2 rounded-lg bg-surface-2 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-12" />
          </div>
          <Skeleton className="h-2.5 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton for `PersonalProgress` (full 6-card grid). */
export function PersonalProgressSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-busy="true">
      <span className="sr-only">Cargando tu progreso…</span>
      <Panel className="gap-2 p-5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </Panel>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, idx) => (
          <div key={idx} className="flex flex-col gap-3 rounded-card bg-card p-5 shadow-card">
            <div className="flex items-start gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
            <div className="space-y-1.5 pt-2">
              <Skeleton className="h-1.5 w-full rounded-full" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Skeleton for `SharedSpaceBalances`. */
export function SharedSpaceBalancesSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <Panel className="gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="size-9 rounded-full" />
        </div>
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-12 w-full rounded-2xl" />
      </Panel>
      <Panel className="gap-3 p-5">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-14 w-full rounded-2xl" />
      </Panel>
    </div>
  );
}

/** Skeleton for `SharedSpaceScreen`. */
export function SharedSpaceSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Panel className="gap-2 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-6 w-44" />
          </div>
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
      </Panel>
      <SharedSpaceBalancesSkeleton />
    </div>
  );
}

/** Skeleton for `SettingsScreen` dynamic fallback. */
export function SettingsSkeleton() {
  return (
    <div className="space-y-4 pb-6" aria-busy="true">
      <Skeleton className="h-8 w-24" />
      <Panel className="gap-3 p-5">
        <Skeleton className="h-4 w-72 max-w-full" />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Skeleton className="h-11 flex-1 rounded-full" />
          <Skeleton className="h-11 flex-1 rounded-full" />
        </div>
      </Panel>
      {Array.from({ length: 5 }, (_, idx) => (
        <Panel key={idx} className="p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-3.5 w-52 max-w-full" />
            </div>
          </div>
        </Panel>
      ))}
    </div>
  );
}

/** Skeleton for `NotificationHistory`. */
export function NotificationListSkeleton() {
  return (
    <div className="flex flex-col gap-2" role="status" aria-busy="true">
      <span className="sr-only">Cargando notificaciones…</span>
      {Array.from({ length: 4 }, (_, idx) => (
        <div key={idx} className="flex items-start gap-3 rounded-lg border border-border bg-card p-3">
          <Skeleton className="mt-0.5 size-8 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Skeleton for `OnboardingStep5`, `OnboardingStep6` and `OnboardingWizard` dynamic fallback. */
export function OnboardingPanelSkeleton() {
  return (
    <div className="mx-auto w-full max-w-md px-4" role="status" aria-busy="true">
      <span className="sr-only">Cargando…</span>
      <Panel>
        <PanelHeader className="space-y-2">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-4 w-full" />
        </PanelHeader>
        <PanelBody className="space-y-4">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-full" />
        </PanelBody>
      </Panel>
    </div>
  );
}

/** Generic structured list skeleton used across cards/rows (`DebtList`, `InstallmentLoanList`, settings lists, `CommandPalette`). */
export function ListRowsSkeleton({ rows = 3, compact = false }: { rows?: number; compact?: boolean }) {
  return (
    <div className="space-y-2.5" aria-busy="true">
      {Array.from({ length: rows }, (_, idx) =>
        compact ? (
          <div key={idx} className="flex items-center gap-3 rounded-2xl bg-surface-2/60 px-3.5 py-2.5">
            <Skeleton className="size-8 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-40 max-w-full" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-4 w-16 shrink-0" />
          </div>
        ) : (
          <Panel key={idx} className="gap-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-5 w-44 max-w-full" />
                  <Skeleton className="h-3.5 w-32" />
                </div>
              </div>
              <Skeleton className="h-8 w-16 rounded-full" />
            </div>
            <Skeleton className="h-2.5 w-full rounded-full" />
          </Panel>
        ),
      )}
    </div>
  );
}
