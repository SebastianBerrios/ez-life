'use client';

import React, { useEffect, useState } from 'react';
import { CalendarClock, Coins, Layers, PieChart, Tags, Wallet } from 'lucide-react';
import { LocalProfileRepository } from '../../../infrastructure/repositories/local/LocalProfileRepository';
import {
  DEFAULT_USD_PEN_RATE_MILLI,
  formatExchangeRateMilli,
  parseExchangeRateMilli,
} from '../../../core/use-cases/convertMoneyCents';
import type { Profile } from '../../../core/domain/models/types';
import type { AccountFocus } from '../../../core/use-cases/paletteCommand';
import { useRevealTarget } from '../../hooks/useRevealTarget';
import { Button } from '@/components/ui/button';
import { CollapsibleSection } from '@/components/ui/collapsible-section';
import { Input } from '@/components/ui/input';
import PaymentAccountSettings from '../PaymentAccountSettings';
import IncomeSourceSettings from '../IncomeSourceSettings';
import RecurringMovementSettings from './RecurringMovementSettings';
import OnboardingStep5 from '../OnboardingStep5';
import OnboardingStep6 from '../OnboardingStep6';

export type FinancesConfigSectionId =
  | 'accounts'
  | 'income'
  | 'recurrences'
  | 'distribution'
  | 'categories'
  | 'exchange';

interface Props {
  userId: string;
  focus?: AccountFocus;
  focusNonce?: number;
  onFocusHandled?: () => void;
  editAccountId?: string;
  editAccountNonce?: number;
  onEditAccountHandled?: () => void;
  onTransfer?: (fromAccountId?: string) => void;
  onChanged?: () => void;
}

/**
 * Finanzas → Configuración (spec 021 RF-02):
 * Centralizes accounts/balances, income sources, monthly recurrences, 50/30/20 percentages,
 * expense categories/subcategories/limits, and USD->PEN reference rate inside Finanzas.
 */
export default function FinancesConfigSection({
  userId,
  focus,
  focusNonce,
  onFocusHandled,
  editAccountId,
  editAccountNonce,
  onEditAccountHandled,
  onTransfer,
  onChanged,
}: Props) {
  const [openSections, setOpenSections] = useState<Set<FinancesConfigSectionId>>(() => {
    const initial = new Set<FinancesConfigSectionId>(['accounts']);
    if (focus || editAccountId) initial.add('accounts');
    return initial;
  });

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [exchangeRateInput, setExchangeRateInput] = useState(() => formatExchangeRateMilli(DEFAULT_USD_PEN_RATE_MILLI));
  const [savingExchangeRate, setSavingExchangeRate] = useState(false);
  const [exchangeRateStatus, setExchangeRateStatus] = useState<string | null>(null);
  const [exchangeRateError, setExchangeRateError] = useState<string | null>(null);

  useEffect(() => {
    if (!focus && !editAccountId) return;
    setOpenSections((prev) => {
      if (prev.has('accounts')) return prev;
      const next = new Set(prev);
      next.add('accounts');
      return next;
    });
  }, [focus, focusNonce, editAccountId, editAccountNonce]);

  useRevealTarget(focus ? `account-${focus.id}` : undefined, focusNonce, openSections.has('accounts'), onFocusHandled);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const data = await new LocalProfileRepository().get(userId);
        if (active && data) {
          setProfile(data);
          setExchangeRateInput(formatExchangeRateMilli(data.usd_pen_rate_milli ?? DEFAULT_USD_PEN_RATE_MILLI));
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setProfileLoading(false);
      }
    };
    void loadProfile();
    return () => { active = false; };
  }, [userId]);

  const toggleSection = (id: FinancesConfigSectionId, open: boolean) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleSaveExchangeRate = async () => {
    if (savingExchangeRate) return;
    setExchangeRateError(null);
    setExchangeRateStatus(null);
    setSavingExchangeRate(true);
    try {
      const rateMilli = parseExchangeRateMilli(exchangeRateInput);
      const formatted = formatExchangeRateMilli(rateMilli);
      const current = profile ?? { id: userId, created_at: new Date(), updated_at: new Date() };
      const updated = await new LocalProfileRepository().save({ ...current, usd_pen_rate_milli: rateMilli, id: userId });
      setProfile(updated);
      setExchangeRateInput(formatted);
      setExchangeRateStatus(`Tipo de cambio guardado: S/ ${formatted} por US$ 1.00.`);
      onChanged?.();
    } catch (err) {
      setExchangeRateError(err instanceof Error ? err.message : 'Ingresa un tipo de cambio válido.');
    } finally {
      setSavingExchangeRate(false);
    }
  };

  return (
    <section aria-label="Configuración de Finanzas" data-testid="finances-config-section" className="flex flex-col gap-3">
      <CollapsibleSection
        variant="panel"
        testId="finances-config-accounts"
        icon={<Wallet className="size-4" />}
        title="Cuentas y saldos"
        subtitle="Saldos iniciales, tarjetas de crédito y transferencias"
        open={openSections.has('accounts')}
        onOpenChange={(open) => toggleSection('accounts', open)}
      >
        <div className="pt-2">
          <PaymentAccountSettings
            userId={userId}
            editAccountId={editAccountId}
            editNonce={editAccountNonce}
            onEditHandled={onEditAccountHandled}
            onTransfer={onTransfer}
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        variant="panel"
        testId="finances-config-income"
        icon={<Coins className="size-4" />}
        title="Fuentes de ingreso"
        subtitle="Sueldos, honorarios y días habituales de pago"
        open={openSections.has('income')}
        onOpenChange={(open) => toggleSection('income', open)}
      >
        <div className="pt-2">
          <IncomeSourceSettings userId={userId} />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        variant="panel"
        testId="finances-config-recurrences"
        icon={<CalendarClock className="size-4" />}
        title="Ingresos y egresos mensuales"
        subtitle="Gastos e ingresos fijos programados para Por registrar"
        open={openSections.has('recurrences')}
        onOpenChange={(open) => toggleSection('recurrences', open)}
      >
        <div className="pt-2">
          <RecurringMovementSettings userId={userId} />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        variant="panel"
        testId="finances-config-distribution"
        icon={<PieChart className="size-4" />}
        title="Distribución 50/30/20"
        subtitle="Porcentajes y bloques de presupuesto mensual"
        open={openSections.has('distribution')}
        onOpenChange={(open) => toggleSection('distribution', open)}
      >
        <div className="pt-2">
          <OnboardingStep5
            profileId={userId}
            embedded
            onComplete={() => { onChanged?.(); }}
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        variant="panel"
        testId="finances-config-categories"
        icon={<Tags className="size-4" />}
        title="Categorías y subcategorías"
        subtitle="Categorías de gasto, subcategorías y límites mensuales"
        open={openSections.has('categories')}
        onOpenChange={(open) => toggleSection('categories', open)}
      >
        <div className="pt-2">
          <OnboardingStep6
            profileId={userId}
            embedded
            onComplete={() => { onChanged?.(); }}
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        variant="panel"
        testId="finances-config-exchange"
        icon={<Layers className="size-4" />}
        title="Tipo de cambio (USD → PEN)"
        subtitle="Referencia offline para cuentas en dólares"
        open={openSections.has('exchange')}
        onOpenChange={(open) => toggleSection('exchange', open)}
      >
        <div className="space-y-3 pt-2">
          <p className="text-body-sm text-muted-foreground">
            Se usa offline como sugerencia para cuentas en dólares. Cada movimiento guarda su propio tipo de cambio congelado.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="usd-pen-rate" className="sr-only">Tipo de cambio de soles por dólar</label>
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground" aria-hidden="true">S/</span>
              <Input
                id="usd-pen-rate"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className="bg-card pl-9"
                placeholder="3.750"
                value={exchangeRateInput}
                onChange={e => {
                  setExchangeRateInput(e.target.value.replace(/[^0-9.,]/g, ''));
                  setExchangeRateStatus(null);
                  setExchangeRateError(null);
                }}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              loading={savingExchangeRate}
              disabled={profileLoading || savingExchangeRate}
              onClick={() => void handleSaveExchangeRate()}
            >
              Guardar tipo de cambio
            </Button>
          </div>
          {exchangeRateStatus && <p role="status" className="text-body-sm text-success">{exchangeRateStatus}</p>}
          {exchangeRateError && <p role="alert" className="text-body-sm text-destructive">{exchangeRateError}</p>}
        </div>
      </CollapsibleSection>
    </section>
  );
}
