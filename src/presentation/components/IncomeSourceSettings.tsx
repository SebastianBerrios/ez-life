'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { IncomeSource } from '../../core/domain/models/types';
import { LocalIncomeSourceRepository } from '../../infrastructure/repositories/local/LocalIncomeSourceRepository';
import { onLocalChanges } from '../../infrastructure/db/localChanges';
import { parseMoney } from '../../core/use-cases/parseMoney';
import { parseDayOfMonth } from '../../core/use-cases/parseDayOfMonth';
import { centsToAmountInput } from '../../core/use-cases/addQuickAmount';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Money } from '@/components/ui/money';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ListRowsSkeleton } from './skeletons';

type SheetState = { open: boolean; existing?: IncomeSource };

export default function IncomeSourceSettings({ userId }: { userId: string }) {
  const [sources, setSources] = useState<IncomeSource[] | null>(null);
  const [sheet, setSheet] = useState<SheetState>({ open: false });
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [payDay, setPayDay] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<IncomeSource | null>(null);

  const load = useCallback(async () => {
    try {
      const rows = await new LocalIncomeSourceRepository().getAll(userId);
      setSources(rows);
    } catch (cause) {
      console.error(cause);
      setSources(current => current ?? []);
    }
  }, [userId]);

  useEffect(() => {
    void load();
    return onLocalChanges(['income_sources'], () => { void load(); });
  }, [load]);

  const openCreate = () => {
    setName('');
    setAmount('');
    setPayDay('');
    setError('');
    setSheet({ open: true });
  };

  const openEdit = (source: IncomeSource) => {
    setName(source.name);
    setAmount(centsToAmountInput(source.amount));
    setPayDay(source.pay_day !== undefined ? String(source.pay_day) : '');
    setError('');
    setSheet({ open: true, existing: source });
  };

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusy(true);
    setError('');
    try {
      await new LocalIncomeSourceRepository().delete(pendingDelete.id);
      setPendingDelete(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo eliminar.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const parsedPayDay = parseDayOfMonth(payDay);
      await new LocalIncomeSourceRepository().save({
        id: sheet.existing?.id ?? '',
        user_id: userId,
        name,
        amount: parseMoney(amount),
        pay_day: parsedPayDay,
      });
      setSheet({ open: false });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  }

  if (sources === null) {
    return <ListRowsSkeleton rows={2} compact />;
  }

  return (
    <div className="space-y-3">
      <p className="text-body-md text-muted-foreground">
        Tus fuentes de ingreso mensuales esperadas y el día habitual de pago. Se muestran en Por registrar para ayudarte a llevar el control.
      </p>

      {sources.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Todavía no tienes fuentes de ingreso.</p>
      ) : (
        <ul className="space-y-2.5">
          {sources.map(source => (
            <li
              key={source.id}
              data-testid={`income-source-${source.id}`}
              className="space-y-2 rounded-2xl bg-surface-2/60 px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="min-w-0 flex-1 truncate text-body-md font-medium text-foreground">
                  {source.name}
                </span>
                <Badge variant={source.pay_day !== undefined ? 'primary' : 'neutral'}>
                  {source.pay_day !== undefined ? `Día ${source.pay_day}` : 'Sin día fijo'}
                </Badge>
                <Money
                  cents={source.amount}
                  size="sm"
                  aria-label={`Ingreso mensual de ${source.name}`}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Editar ${source.name}`}
                  onClick={() => openEdit(source)}
                >
                  <Pencil />
                  Editar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Eliminar ${source.name}`}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={busy}
                  onClick={() => setPendingDelete(source)}
                >
                  <Trash2 />
                  Eliminar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && !sheet.open && <p role="alert" className="text-body-md text-destructive">{error}</p>}

      <Button type="button" variant="outline" className="w-full" onClick={openCreate}>
        <Plus />
        Nueva fuente de ingreso
      </Button>

      <Sheet open={sheet.open} onOpenChange={(open) => { if (!open) setSheet({ open: false }); }}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{sheet.existing ? 'Editar fuente de ingreso' : 'Nueva fuente de ingreso'}</SheetTitle>
            <SheetDescription className="sr-only">
              Nombre, monto mensual esperado y día opcional de pago de la fuente de ingreso.
            </SheetDescription>
          </SheetHeader>
          <form className="space-y-4 pt-2" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="source-name">Nombre de la fuente</Label>
              <Input
                id="source-name"
                required
                placeholder="Ej. Sueldo, Freelance"
                value={name}
                onChange={event => setName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="source-amount">Ingreso mensual esperado</Label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground" aria-hidden="true">S/</span>
                <Input
                  id="source-amount"
                  inputMode="decimal"
                  required
                  className="pl-9 tabular-nums"
                  placeholder="0.00"
                  value={amount}
                  onChange={event => setAmount(event.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="source-pay-day">Día de pago</Label>
                <span className="text-xs text-muted-foreground">Opcional</span>
              </div>
              <Input
                id="source-pay-day"
                type="text"
                inputMode="numeric"
                className="tabular-nums"
                placeholder="Ej. 28"
                value={payDay}
                onChange={event => setPayDay(event.target.value.replace(/[^0-9]/g, ''))}
              />
              <p className="text-body-sm text-muted-foreground">
                Te avisaremos 7 días antes en Por registrar. Si lo dejas vacío, aparecerá pendiente durante el mes.
              </p>
            </div>
            {error && <p role="alert" className="text-body-md text-destructive">{error}</p>}
            <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 flex gap-3 border-t border-border/60 bg-popover px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                disabled={busy}
                onClick={() => setSheet({ open: false })}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={busy} disabled={busy} className="flex-1">
                {sheet.existing ? 'Guardar fuente' : 'Agregar fuente'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        title="Eliminar fuente de ingreso"
        description={pendingDelete ? `¿Eliminar "${pendingDelete.name}" de tus fuentes de ingreso?` : ''}
        confirmLabel="Eliminar"
        busy={busy}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
