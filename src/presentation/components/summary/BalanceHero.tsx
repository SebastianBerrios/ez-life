'use client';

import React from 'react';
import { Panel } from '@/components/ui/panel';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { formatMoney } from '../../../core/use-cases/formatMoney';
import type { MonthBalance } from '../../../core/domain/models/types';
import { HideAmountsToggle, SUMMARY_MASKED_AMOUNT } from './HideAmountsToggle';

interface Props {
  balance: MonthBalance;
  hidden: boolean;
  onToggleHidden: () => void;
}

export default function BalanceHero({ balance, hidden, onToggleHidden }: Props) {
  const money = (cents: number) => (hidden ? SUMMARY_MASKED_AMOUNT : formatMoney(cents));

  const extraLines: string[] = [];
  if (balance.ahorraste > 0) extraLines.push(`Ahorraste ${money(balance.ahorraste)}`);
  if (balance.sacaste > 0) extraLines.push(`Sacaste ${money(balance.sacaste)} de tus ahorros`);
  if (balance.ajuste !== 0) extraLines.push(`Ajuste de saldo ${money(balance.ajuste)}`);

  return (
    <Panel
      aria-label="Balance del mes"
      className="relative gap-3 overflow-hidden p-6"
      data-tour="balance"
      data-testid="balance-hero"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -right-14 size-44 rounded-full bg-primary/10 blur-2xl dark:bg-primary/15"
      />
      <div className="relative flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">Balance del mes</span>
        <HideAmountsToggle hidden={hidden} onToggle={onToggleHidden} className="-my-2 -mr-2" />
      </div>

      <div aria-live="polite" data-testid="balance-amount" className="relative font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
        <AnimatedMoney cents={balance.balance} hidden={hidden} maskedText={SUMMARY_MASKED_AMOUNT} />
      </div>

      <p className="relative text-sm text-muted-foreground" data-testid="balance-flows">
        {`Entró ${money(balance.entro)} · Salió ${money(balance.salio)}`}
      </p>

      {extraLines.length > 0 && (
        <div className="relative flex flex-col gap-1 text-sm text-muted-foreground" data-testid="balance-extras">
          {extraLines.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
      )}

      {balance.balance < 0 && (
        <p className="relative text-sm text-muted-foreground" data-testid="balance-negative-note">
          Gastaste más de lo que tenías este mes
        </p>
      )}
    </Panel>
  );
}
