import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import IncomeSourceSettings from './IncomeSourceSettings';
import { db } from '../../infrastructure/db/db';
import { LocalIncomeSourceRepository } from '../../infrastructure/repositories/local/LocalIncomeSourceRepository';

const U = 'u';

beforeEach(async () => { await db.delete(); await db.open(); });
afterEach(() => vi.restoreAllMocks());

describe('IncomeSourceSettings', () => {
  it('shows an empty state and lists real sources as cards with badge and amount', async () => {
    const { unmount } = render(<IncomeSourceSettings userId={U} />);
    expect(await screen.findByText('Todavía no tienes fuentes de ingreso.')).toBeInTheDocument();
    unmount();

    await new LocalIncomeSourceRepository().save({ id: '', user_id: U, name: 'Sueldo', amount: 300050, pay_day: 28 });
    render(<IncomeSourceSettings userId={U} />);
    const row = (await screen.findByText('Sueldo')).closest('li')!;
    expect(within(row).getByLabelText('Ingreso mensual de Sueldo')).toHaveTextContent(/S\/\s?3,000\.50/);
    expect(within(row).getByText('Día 28')).toBeInTheDocument();
  });

  it('adds a source with optional pay day via Sheet, parsing the amount into integer cents', async () => {
    const user = userEvent.setup();
    render(<IncomeSourceSettings userId={U} />);
    await screen.findByText('Todavía no tienes fuentes de ingreso.');

    await user.click(screen.getByRole('button', { name: 'Nueva fuente de ingreso' }));
    await user.type(screen.getByLabelText('Nombre de la fuente'), 'Freelance');
    await user.type(screen.getByLabelText('Ingreso mensual esperado'), '1,250.75');
    await user.type(screen.getByLabelText('Día de pago'), '15');
    await user.click(screen.getByRole('button', { name: 'Agregar fuente' }));

    expect(await screen.findByText('Freelance')).toBeInTheDocument();
    expect(screen.getByText('Día 15')).toBeInTheDocument();
    const saved = await new LocalIncomeSourceRepository().getAll(U);
    expect(saved[0].amount).toBe(125075);
    expect(saved[0].pay_day).toBe(15);
  });

  it('rejects an amount with more than two decimals and saves nothing', async () => {
    const user = userEvent.setup();
    render(<IncomeSourceSettings userId={U} />);
    await user.click(await screen.findByRole('button', { name: 'Nueva fuente de ingreso' }));
    await user.type(screen.getByLabelText('Nombre de la fuente'), 'Freelance');
    await user.type(screen.getByLabelText('Ingreso mensual esperado'), '10.123');
    await user.click(screen.getByRole('button', { name: 'Agregar fuente' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ingresa un monto con hasta dos decimales.');
    expect(await new LocalIncomeSourceRepository().getAll(U)).toEqual([]);
  });

  it('edits a source with the amount and pay day prefilled from cents', async () => {
    const user = userEvent.setup();
    await new LocalIncomeSourceRepository().save({ id: '', user_id: U, name: 'Sueldo', amount: 300005, pay_day: 25 });
    render(<IncomeSourceSettings userId={U} />);

    await user.click(await screen.findByRole('button', { name: 'Editar Sueldo' }));
    expect(screen.getByLabelText('Ingreso mensual esperado')).toHaveValue('3000.05');
    expect(screen.getByLabelText('Nombre de la fuente')).toHaveValue('Sueldo');
    expect(screen.getByLabelText('Día de pago')).toHaveValue('25');

    await user.clear(screen.getByLabelText('Ingreso mensual esperado'));
    await user.type(screen.getByLabelText('Ingreso mensual esperado'), '3200');
    await user.click(screen.getByRole('button', { name: 'Guardar fuente' }));

    await waitFor(async () => expect((await new LocalIncomeSourceRepository().getAll(U))[0].amount).toBe(320000));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('cancels an edit without saving', async () => {
    const user = userEvent.setup();
    await new LocalIncomeSourceRepository().save({ id: '', user_id: U, name: 'Sueldo', amount: 300000 });
    render(<IncomeSourceSettings userId={U} />);
    await user.click(await screen.findByRole('button', { name: 'Editar Sueldo' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('deletes only after confirmation via ConfirmDialog', async () => {
    const user = userEvent.setup();
    await new LocalIncomeSourceRepository().save({ id: '', user_id: U, name: 'Sueldo', amount: 300000 });
    render(<IncomeSourceSettings userId={U} />);

    await user.click(await screen.findByRole('button', { name: 'Eliminar Sueldo' }));
    const cancelDialog = await screen.findByRole('dialog');
    await user.click(within(cancelDialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Sueldo')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Eliminar Sueldo' }));
    const confirmDialog = await screen.findByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(screen.queryByText('Sueldo')).toBeNull());
  });

  it('shows initial skeleton while loading and sets aria-busy on submit while saving', async () => {
    let resolveLoad!: (rows: Awaited<ReturnType<LocalIncomeSourceRepository['getAll']>>) => void;
    vi.spyOn(LocalIncomeSourceRepository.prototype, 'getAll').mockImplementationOnce(
      () => new Promise(resolve => { resolveLoad = resolve; }),
    );
    const { container } = render(<IncomeSourceSettings userId={U} />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByText('Todavía no tienes fuentes de ingreso.')).toBeNull();

    resolveLoad([]);
    expect(await screen.findByText('Todavía no tienes fuentes de ingreso.')).toBeInTheDocument();

    let resolveSave!: (saved: Awaited<ReturnType<LocalIncomeSourceRepository['save']>>) => void;
    vi.spyOn(LocalIncomeSourceRepository.prototype, 'save').mockImplementationOnce(
      () => new Promise(resolve => { resolveSave = resolve; }),
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Nueva fuente de ingreso' }));
    await user.type(screen.getByLabelText('Nombre de la fuente'), 'Bono');
    await user.type(screen.getByLabelText('Ingreso mensual esperado'), '500');
    const submitBtn = screen.getByRole('button', { name: 'Agregar fuente' });
    await user.click(submitBtn);

    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveAttribute('aria-busy', 'true');

    resolveSave({ id: 's1', user_id: U, name: 'Bono', amount: 50000, created_at: new Date(), updated_at: new Date() });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
