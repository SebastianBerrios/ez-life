'use client';

import React from 'react';
import { ArrowLeftRight, ChevronRight } from 'lucide-react';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import type { CurrencyCode } from '../../../core/domain/models/types';
import type { LoanFocus } from '../../../core/use-cases/paletteCommand';
import { formatMoney } from '../../../core/use-cases/formatMoney';
import type { SummaryAccountItem, SummaryDebts } from '../../hooks/useSummaryData';
import { SUMMARY_MASKED_AMOUNT } from './HideAmountsToggle';

const ACCOUNT_KIND_LABELS: Record<SummaryAccountItem['kind'], string> = {
  debit: 'Débito',
  cash: 'Efectivo',
  savings: 'Ahorro',
};

interface Props {
  accounts: SummaryAccountItem[];
  debts: SummaryDebts;
  hidden?: boolean;
  onAddCreditLimit?: (accountId: string) => void;
  onOpenDebt?: (target: LoanFocus) => void;
  onTransfer?: (preset?: { fromAccountId?: string; toAccountId?: string; description?: string }) => void;
}

/**
 * Section 3 of the minimalist Summary: "Cuentas" and "Deudas" (spec 013 FR-034, FR-035; spec 021 RF-01, RF-07).
 * Stacked on mobile, side-by-side on desktop (`md:grid-cols-2`). Pure presentation.
 */
export default function AccountsAndDebts({
  accounts,
  debts,
  hidden = false,
  onAddCreditLimit,
  onOpenDebt,
  onTransfer,
}: Props) {
  const money = (cents: number, currency?: CurrencyCode) =>
    hidden ? SUMMARY_MASKED_AMOUNT : formatMoney(cents, { currency });
  const hasDebts = debts.cards.length > 0 || debts.loans.length > 0 || debts.informalDebts.length > 0;
  const totalAccountsCount = accounts.length + debts.cards.length;

  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
      data-tour="accounts"
      data-testid="accounts-and-debts"
    >
      <Panel aria-label="Cuentas" className="gap-3 p-5" data-testid="summary-accounts">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-fredoka text-lg font-semibold text-foreground">Cuentas</h2>
          {onTransfer && totalAccountsCount >= 2 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onTransfer()}
            >
              <ArrowLeftRight className="size-3.5" aria-hidden="true" />
              Transferir
            </Button>
          )}
        </div>
        {accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no tienes cuentas registradas.</p>
        ) : (
          <ul className="space-y-2">
            {accounts.map(account => (
              <li
                key={account.id}
                data-testid={`summary-account-${account.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2/60 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{account.name}</p>
                  <p className="text-xs text-muted-foreground">{ACCOUNT_KIND_LABELS[account.kind]}</p>
                </div>
                <span className="shrink-0 font-fredoka text-base font-semibold text-foreground">
                  {money(account.balanceCents, account.currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel aria-label="Deudas" className="gap-3 p-5" data-testid="summary-debts">
        <h2 className="font-fredoka text-lg font-semibold text-foreground">Deudas</h2>
        {!hasDebts ? (
          <p className="text-sm text-muted-foreground">
            No tienes tarjetas ni préstamos. Si los tienes, agrégalos para ver cuánto debes.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {debts.cards.map(card => {
              const paySuffix = card.paymentDay !== undefined ? ` · Pagas el ${card.paymentDay}` : '';
              const paidThisMonth = card.paidThisMonthCents ?? 0;
              const summaryText = card.creditLimit !== undefined
                ? `Usaste ${money(card.owed, card.currency)} de ${money(card.creditLimit, card.currency)}${paySuffix}`
                : `Debes ${money(card.owed, card.currency)}${paySuffix}`;

              const cardContent = (
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left">
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">{card.name}</p>
                    <p className="text-sm text-muted-foreground">{summaryText}</p>
                    <p className="text-xs text-muted-foreground">
                      {`Pagado este mes: ${money(paidThisMonth, card.currency)}`}
                    </p>
                  </div>
                  {onOpenDebt && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                </div>
              );

              return (
                <li
                  key={card.accountId}
                  data-testid={`summary-card-${card.accountId}`}
                  className="space-y-2 rounded-2xl bg-surface-2/60 p-1.5"
                >
                  {onOpenDebt ? (
                    <button
                      type="button"
                      aria-label={`Operar tarjeta ${card.name}`}
                      onClick={() => onOpenDebt({ kind: 'credit-card', id: card.accountId })}
                      className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left outline-none transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {cardContent}
                    </button>
                  ) : (
                    <div className="px-2 py-1">{cardContent}</div>
                  )}

                  {card.creditLimit === undefined && onAddCreditLimit && (
                    <div className="px-2 pb-1">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="min-h-11"
                        onClick={() => onAddCreditLimit(card.accountId)}
                      >
                        Agregar línea de crédito
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}

            {debts.loans.map(loan => {
              const paidLine = loan.installmentCount !== undefined && loan.paidInstallments !== undefined
                ? `Pagado ${money(loan.paidAmountCents ?? 0)} · ${loan.paidInstallments} de ${loan.installmentCount} cuotas`
                : null;
              const content = (
                <>
                  <div className="min-w-0 space-y-0.5 text-left">
                    <p className="truncate text-sm font-medium text-foreground">{loan.name}</p>
                    {paidLine && <p className="text-xs text-muted-foreground">{paidLine}</p>}
                    <p className="text-xs text-muted-foreground">
                      {`Próxima cuota ${money(loan.nextInstallment.amountCents)}${loan.paymentDay !== undefined ? ` · día ${loan.paymentDay}` : ''}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-fredoka text-base font-semibold text-foreground">
                      {money(loan.remainingBalanceCents)}
                    </span>
                    {onOpenDebt && <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />}
                  </div>
                </>
              );

              return (
                <li
                  key={loan.id}
                  data-testid={`summary-loan-${loan.id}`}
                  className="rounded-2xl bg-surface-2/60 p-1.5"
                >
                  {onOpenDebt ? (
                    <button
                      type="button"
                      aria-label={`Operar préstamo ${loan.name}`}
                      onClick={() => onOpenDebt({ kind: 'installment-loan', id: loan.id })}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-left outline-none transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-3 px-2 py-1">{content}</div>
                  )}
                </li>
              );
            })}

            {debts.informalDebts.map(debt => {
              const paidLine = debt.totalAmountCents !== undefined && debt.paidAmountCents !== undefined
                ? `Pagado ${money(debt.paidAmountCents)} de ${money(debt.totalAmountCents)}`
                : null;
              const content = (
                <>
                  <div className="min-w-0 space-y-0.5 text-left">
                    <p className="truncate text-sm font-medium text-foreground">{debt.name}</p>
                    {paidLine && <p className="text-xs text-muted-foreground">{paidLine}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-fredoka text-base font-semibold text-foreground">
                      {`Debes ${money(debt.remainingBalanceCents)}`}
                    </span>
                    {onOpenDebt && <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />}
                  </div>
                </>
              );

              return (
                <li
                  key={debt.id}
                  data-testid={`summary-informal-debt-${debt.id}`}
                  className="rounded-2xl bg-surface-2/60 p-1.5"
                >
                  {onOpenDebt ? (
                    <button
                      type="button"
                      aria-label={`Operar deuda con ${debt.name}`}
                      onClick={() => onOpenDebt({ kind: 'debt', id: debt.id })}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-left outline-none transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-3 px-2 py-1">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
