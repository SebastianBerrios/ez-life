import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MovementForm from './MovementForm';
import { db } from '../../infrastructure/db/db';
import { LocalCategoryRepository } from '../../infrastructure/repositories/local/LocalCategoryRepository';
import { LocalPaymentAccountRepository } from '../../infrastructure/repositories/local/LocalPaymentAccountRepository';

const U = 'u-nat';

beforeEach(async () => {
  await db.delete();
  await db.open();
  const catRepo = new LocalCategoryRepository();
  const bucket = await catRepo.saveDistributionCategory({
    id: '',
    user_id: U,
    name: 'Necesidades',
    percentage: 50,
    is_default: true,
    is_savings: false,
  });
  await catRepo.saveExpenseCategory(
    { id: '', user_id: U, distribution_category_id: bucket.id, name: 'Alimentación', monthly_limit: 40000 },
    ['Almuerzo'],
  );
  await catRepo.saveExpenseCategory(
    { id: '', user_id: U, distribution_category_id: bucket.id, name: 'Transporte' },
    ['Taxi'],
  );
  const accRepo = new LocalPaymentAccountRepository();
  await accRepo.ensureDefault(U);
  await accRepo.save({ id: '', user_id: U, name: 'Yape', kind: 'debit', opening_balance: 50000 });
});

describe('MovementForm — natural language quick entry & post-save insight (spec 017)', () => {
  it('prefills amount, account, category and description from offline natural phrase and shows category-limit insight on Guardar y registrar otro', async () => {
    const user = userEvent.setup();
    const onSavedAndNew = vi.fn();

    render(
      <MovementForm
        userId={U}
        type="EXPENSE"
        onComplete={vi.fn()}
        onCancel={vi.fn()}
        onSavedAndNew={onSavedAndNew}
      />,
    );

    const quickInput = await screen.findByLabelText(/entrada rápida offline/i);
    await screen.findByText('Yape');

    await user.type(quickInput, '25 almuerzo yape');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(screen.getByRole('textbox', { name: /monto/i })).toHaveValue('25.00');
    expect(screen.getByLabelText(/concepto/i)).toHaveValue('Almuerzo');
    expect(screen.getByText(/Detectado: monto, cuenta, categoría/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar y registrar otro' }));

    await waitFor(() => expect(onSavedAndNew).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/llevas S\/ 25\.00 de S\/ 400\.00 en Alimentación/i)).toBeInTheDocument();
  });
});
