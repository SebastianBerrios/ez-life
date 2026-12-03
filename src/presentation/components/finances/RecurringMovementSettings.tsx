'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import type {
  DistributionCategory,
  ExpenseCategory,
  MovementRecurrence,
  PaymentAccount,
} from '../../../core/domain/models/types';
import { LocalMovementRecurrenceRepository } from '../../../infrastructure/repositories/local/LocalMovementRecurrenceRepository';
import { LocalPaymentAccountRepository } from '../../../infrastructure/repositories/local/LocalPaymentAccountRepository';
import { LocalCategoryRepository } from '../../../infrastructure/repositories/local/LocalCategoryRepository';
import { onLocalChanges } from '../../../infrastructure/db/localChanges';
import { parseMoney } from '../../../core/use-cases/parseMoney';
import { parseDayOfMonth } from '../../../core/use-cases/parseDayOfMonth';
import { centsToAmountInput } from '../../../core/use-cases/addQuickAmount';
import { usableAccounts } from '../../../core/use-cases/transferAccounts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Money } from '@/components/ui/money';
import { Segmented } from '@/components/ui/segmented';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ListRowsSkeleton } from '../skeletons';

const TYPE_OPTIONS = [
  { value: 'EXPENSE', label: 'Gasto' },
  { value: 'INCOME', label: 'Ingreso' },
];

const NONE = '__none__';

export default function RecurringMovementSettings({ userId }: { userId: string }) {
  const [rules, setRules] = useState<MovementRecurrence[] | null>(null);
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [buckets, setBuckets] = useState<DistributionCategory[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<MovementRecurrence | undefined>();
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [dayOfMonth, setDayOfMonth] = useState('');
  const [accountId, setAccountId] = useState<string>(NONE);
  const [distributionId, setDistributionId] = useState<string>(NONE);
  const [expenseCategoryId, setExpenseCategoryId] = useState<string>(NONE);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MovementRecurrence | null>(null);

  const load = useCallback(async () => {
    try {
      const catRepo = new LocalCategoryRepository();
      const [loadedRules, loadedAccounts, loadedBuckets, loadedCategories] = await Promise.all([
        new LocalMovementRecurrenceRepository().getAll(userId),
        new LocalPaymentAccountRepository().getAll(userId),
        catRepo.getDistributionCategories(userId),
        catRepo.getExpenseCategories(userId),
      ]);
      setRules(loadedRules);
      setAccounts(usableAccounts(loadedAccounts));
      setBuckets(loadedBuckets);
      setCategories(loadedCategories);
    } catch (err) {
      console.error(err);
      setRules(current => current ?? []);
    }
  }, [userId]);

  useEffect(() => {
    void load();
    return onLocalChanges(
      ['movement_recurrences', 'payment_accounts', 'distribution_categories', 'expense_categories'],
      () => { void load(); },
    );
  }, [load]);

  const openCreate = () => {
    setEditing(undefined);
    setType('EXPENSE');
    setDescription('');
    setAmount('');
    setDayOfMonth('');
    setAccountId(NONE);
    setDistributionId(NONE);
    setExpenseCategoryId(NONE);
    setError('');
    setSheetOpen(true);
  };

  const openEdit = (rule: MovementRecurrence) => {
    setEditing(rule);
    setType(rule.type === 'INCOME' ? 'INCOME' : 'EXPENSE');
    setDescription(rule.description ?? '');
    setAmount(centsToAmountInput(rule.amount));
    setDayOfMonth(String(rule.day_of_month));
    setAccountId(rule.account_id ?? NONE);
    setDistributionId(rule.distribution_category_id ?? NONE);
    setExpenseCategoryId(rule.expense_category_id ?? NONE);
    setError('');
    setSheetOpen(true);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const parsedAmount = parseMoney(amount);
      const parsedDay = parseDayOfMonth(dayOfMonth);
      if (parsedDay === undefined) {
        setError('Ingresa el día del mes (entre 1 y 31).');
        setBusy(false);
        return;
      }
      const now = new Date();
      const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      await new LocalMovementRecurrenceRepository().save({
        id: editing?.id ?? '',
        user_id: userId,
        type,
        amount: parsedAmount,
        date: editing?.date ?? now,
        description,
        is_recurring: true,
        active: editing?.active ?? true,
        day_of_month: parsedDay,
        activated_month: editing?.activated_month ?? monthKey,
        account_id: accountId !== NONE ? accountId : undefined,
        distribution_category_id: type === 'EXPENSE' && distributionId !== NONE ? distributionId : undefined,
        expense_category_id: type === 'EXPENSE' && expenseCategoryId !== NONE ? expenseCategoryId : undefined,
      });
      setSheetOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el movimiento mensual.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (rule: MovementRecurrence) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await new LocalMovementRecurrenceRepository().toggleActive(rule.id, !rule.active);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    setError('');
    try {
      await new LocalMovementRecurrenceRepository().delete(pendingDelete.id);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar.');
    } finally {
      setBusy(false);
    }
  };

  if (rules === null) {
    return <ListRowsSkeleton rows={2} compact />;
  }

  const filteredCategories = distributionId !== NONE
    ? categories.filter(c => c.distribution_category_id === distributionId)
    : categories;

  return (
    <div className="space-y-3" data-testid="recurring-movement-settings">
      <p className="text-body-md text-muted-foreground">
        Programa tus gastos e ingresos mensuales fijos (alquiler, suscripciones, honorarios) para que aparezcan en Por registrar 7 días antes.
      </p>

      {rules.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Todavía no tienes movimientos mensuales programados.</p>
      ) : (
        <ul className="space-y-2.5">
          {rules.map(rule => (
            <li
              key={rule.id}
              data-testid={`recurrence-${rule.id}`}
              className="space-y-2 rounded-2xl bg-surface-2/60 px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="min-w-0 flex-1 truncate text-body-md font-medium text-foreground">
                  {rule.description || (rule.type === 'INCOME' ? 'Ingreso mensual' : 'Gasto mensual')}
                </span>
                <Badge variant={rule.type === 'INCOME' ? 'positive' : 'negative'}>
                  {rule.type === 'INCOME' ? 'Ingreso' : 'Gasto'}
                </Badge>
                <Badge variant="neutral">Día {rule.day_of_month}</Badge>
                {!rule.active && <Badge variant="warning">Pausado</Badge>}
                <Money
                  cents={rule.amount}
                  size="sm"
                  tone={rule.type === 'INCOME' ? 'income' : 'neutral'}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Editar ${rule.description || rule.id}`}
                  onClick={() => openEdit(rule)}
                >
                  <Pencil />
                  Editar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleToggleActive(rule)}
                >
                  {rule.active ? <Pause /> : <Play />}
                  {rule.active ? 'Pausar' : 'Activar'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Eliminar ${rule.description || rule.id}`}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={busy}
                  onClick={() => setPendingDelete(rule)}
                >
                  <Trash2 />
                  Eliminar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && !sheetOpen && <p role="alert" className="text-body-md text-destructive">{error}</p>}

      <Button type="button" variant="outline" className="w-full" onClick={openCreate}>
        <Plus />
        Nuevo movimiento mensual
      </Button>

      <Sheet open={sheetOpen} onOpenChange={(open) => { if (!open) setSheetOpen(false); }}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editing ? 'Editar movimiento mensual' : 'Nuevo movimiento mensual'}</SheetTitle>
            <SheetDescription className="sr-only">
              Configura un ingreso o gasto recurrente mensual para recordarlo en Por registrar.
            </SheetDescription>
          </SheetHeader>
          <form className="space-y-4 pt-2" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Segmented
                ariaLabel="Tipo de movimiento mensual"
                fullWidth
                value={type}
                onValueChange={(value) => setType(value as 'EXPENSE' | 'INCOME')}
                options={TYPE_OPTIONS}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="recurrence-description">Concepto</Label>
              <Input
                id="recurrence-description"
                required
                placeholder={type === 'INCOME' ? 'Ej. Alquiler recibido, Asesoría' : 'Ej. Alquiler, Internet, Gimnasio'}
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="recurrence-amount">Monto</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground" aria-hidden="true">S/</span>
                  <Input
                    id="recurrence-amount"
                    inputMode="decimal"
                    required
                    className="pl-9 tabular-nums"
                    placeholder="0.00"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="recurrence-day">Día del mes</Label>
                <Input
                  id="recurrence-day"
                  type="text"
                  inputMode="numeric"
                  required
                  className="tabular-nums"
                  placeholder="Ej. 5"
                  value={dayOfMonth}
                  onChange={e => setDayOfMonth(e.target.value.replace(/[^0-9]/g, ''))}
                />
              </div>
            </div>

            {accounts.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="recurrence-account">Cuenta habitual (opcional)</Label>
                <Select value={accountId} onValueChange={v => setAccountId(v ?? NONE)}>
                  <SelectTrigger id="recurrence-account" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Sin cuenta fija</SelectItem>
                    {accounts.map(acc => (
                      <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {type === 'EXPENSE' && buckets.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="recurrence-bucket">Bloque 50/30/20 (opcional)</Label>
                <Select
                  value={distributionId}
                  onValueChange={v => {
                    const next = v ?? NONE;
                    setDistributionId(next);
                    setExpenseCategoryId(NONE);
                  }}
                >
                  <SelectTrigger id="recurrence-bucket" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Sin bloque asignado</SelectItem>
                    {buckets.map(b => (
                      <SelectItem key={b.id} value={b.id}>{b.name} ({b.percentage}%)</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {type === 'EXPENSE' && filteredCategories.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="recurrence-category">Categoría de gasto (opcional)</Label>
                <Select value={expenseCategoryId} onValueChange={v => setExpenseCategoryId(v ?? NONE)}>
                  <SelectTrigger id="recurrence-category" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Sin categoría fija</SelectItem>
                    {filteredCategories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {error && <p role="alert" className="text-body-md text-destructive">{error}</p>}

            <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 flex gap-3 border-t border-border/60 bg-popover px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                disabled={busy}
                onClick={() => setSheetOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={busy} disabled={busy} className="flex-1">
                {editing ? 'Guardar cambios' : 'Agregar mensual'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        title="Eliminar movimiento mensual"
        description={pendingDelete ? `¿Eliminar "${pendingDelete.description}" de tus movimientos mensuales?` : ''}
        confirmLabel="Eliminar"
        busy={busy}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
