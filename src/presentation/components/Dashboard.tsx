'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { StaggerGroup, StaggerItem } from '@/components/motion/StaggerList';
import type { QuickRecordKind, QuickRecordTab } from './QuickRecordSheet';
import type { FinancesTab } from './FinancesScreen';
import type { RegistrationPrefill } from '../../core/use-cases/buildRegistrationPrefill';
import type { LoanFocus } from '../../core/use-cases/paletteCommand';
import type { SetupChecklistKey } from '../../core/domain/models/types';
import { useSummaryData } from '../hooks/useSummaryData';
import { useHideAmounts } from '../hooks/useHideAmounts';
import { DashboardSkeleton } from './skeletons';
import BalanceHero from './summary/BalanceHero';
import PendingRegistrations from './summary/PendingRegistrations';
import AccountsAndDebts from './summary/AccountsAndDebts';
import CompactRuleView from './summary/CompactRule';
import PrimaryGoal from './summary/PrimaryGoal';
import SetupChecklistCard from './summary/SetupChecklistCard';

export interface DashboardNavigateOptions {
  /** Finanzas sub-tab to land on. */
  financesTab?: FinancesTab;
}

interface Props {
  userId: string;
  /** Month shown (any date inside it); defaults to the current month. The shell owns the selector. */
  refDate?: Date;
  /** Opens the app-level "Nuevo Registro" sheet (optionally on a given tab/kind). */
  onOpenQuickRecord?: (tab?: QuickRecordTab, kind?: QuickRecordKind) => void;
  /** Opens "Nuevo Registro" prefilled from a "Por registrar" item. */
  onRegisterPending?: (prefill: RegistrationPrefill) => void;
  /** Navigates to Settings and opens the edit form for a legacy credit card without credit_limit. */
  onAddCreditLimit?: (accountId: string) => void;
  /** Opens the corresponding onboarding step in settings mode from the setup checklist card. */
  onCompleteSetup?: (key: SetupChecklistKey) => void;
  /** Navigates to Finanzas -> Préstamos focused on a specific debt/card/loan. */
  onOpenDebt?: (target: LoanFocus) => void;
  /** Opens QuickRecordSheet on the transfer tab. */
  onTransfer?: (preset?: { fromAccountId?: string; toAccountId?: string; description?: string }) => void;
}

/**
 * Minimalist Summary ("Resumen", spec 013 FR-034, SC-009).
 *
 * Sections in strict order:
 * 1. Balance del mes (`BalanceHero`)
 * 2. Por registrar (`PendingRegistrations`, current month only)
 * 3. Cuentas y Deudas (`AccountsAndDebts`, stacked on mobile, side-by-side on desktop)
 * 4. 50/30/20 compacto (`CompactRuleView`)
 * 5. Meta de ahorro principal (`PrimaryGoal`)
 * 6. Checklist de configuración (mounted in US5)
 *
 * Fed exclusively by `useSummaryData`. Single centered column (~720 px) on desktop,
 * no KPI grid, and the shell's "+" button stays the sole primary CTA (FR-038).
 */
export default function Dashboard({
  userId,
  refDate: refDateProp,
  onOpenQuickRecord,
  onRegisterPending,
  onAddCreditLimit,
  onCompleteSetup,
  onOpenDebt,
  onTransfer,
}: Props) {
  const { loading, fetching, view, register, skip, dismissChecklist } = useSummaryData(userId, refDateProp);
  const { hidden, toggle } = useHideAmounts();
  const [skippingKey, setSkippingKey] = useState<string | null>(null);
  const [dismissingChecklist, setDismissingChecklist] = useState(false);

  const handleSkip = async (item: Parameters<typeof skip>[0]) => {
    if (skippingKey) return;
    setSkippingKey(item.key);
    try {
      await skip(item);
    } finally {
      setSkippingKey(null);
    }
  };

  const handleDismissChecklist = async () => {
    if (dismissingChecklist) return;
    setDismissingChecklist(true);
    try {
      await dismissChecklist();
    } finally {
      setDismissingChecklist(false);
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <StaggerGroup
      className={cn(
        'mx-auto w-full max-w-[720px] space-y-4 md:space-y-5 transition-opacity',
        fetching && 'opacity-75',
      )}
    >
      <div aria-busy={fetching || undefined} data-testid="summary-dashboard" className="space-y-4 md:space-y-5">
        <h1 className="sr-only">Resumen</h1>

        {/* 1. Balance del mes */}
        <StaggerItem>
          <BalanceHero balance={view.balance} hidden={hidden} onToggleHidden={toggle} />
        </StaggerItem>

        {/* 2. Por registrar (solo mes en curso real) */}
        {view.isCurrentMonth && (
          <StaggerItem>
            <PendingRegistrations
              items={view.pending}
              hidden={hidden}
              skippingKey={skippingKey}
              onRegister={item => onRegisterPending?.(register(item))}
              onSkip={item => void handleSkip(item)}
            />
          </StaggerItem>
        )}

        {/* 3. Cuentas y Deudas */}
        <StaggerItem>
          <AccountsAndDebts
            accounts={view.accounts}
            debts={view.debts}
            hidden={hidden}
            onAddCreditLimit={onAddCreditLimit}
            onOpenDebt={onOpenDebt}
            onTransfer={onTransfer}
          />
        </StaggerItem>

        {/* 4. 50/30/20 compacto */}
        <StaggerItem>
          <CompactRuleView rule={view.rule} hidden={hidden} />
        </StaggerItem>

        {/* 5. Meta de ahorro principal */}
        <StaggerItem>
          <PrimaryGoal
            goal={view.primaryGoal}
            hidden={hidden}
            onContribute={() => onOpenQuickRecord?.('expense')}
            onCreate={() => onOpenQuickRecord?.('goal', 'savings-goal')}
          />
        </StaggerItem>

        {/* 6. Checklist de configuración */}
        <StaggerItem>
          <SetupChecklistCard
            checklist={view.checklist}
            dismissing={dismissingChecklist}
            onOpenStep={key => onCompleteSetup?.(key)}
            onDismiss={() => void handleDismissChecklist()}
          />
        </StaggerItem>
      </div>
    </StaggerGroup>
  );
}
