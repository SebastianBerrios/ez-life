import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from '../../infrastructure/db/db';
import { LocalCategoryRepository } from '../../infrastructure/repositories/local/LocalCategoryRepository';
import { LocalPaymentAccountRepository } from '../../infrastructure/repositories/local/LocalPaymentAccountRepository';
import { LocalMovementRepository } from '../../infrastructure/repositories/local/LocalMovementRepository';
import { LocalProfileRepository } from '../../infrastructure/repositories/local/LocalProfileRepository';
import { calculateMonthBalance } from '../../core/use-cases/calculateMonthBalance';
import MovementForm from './MovementForm';

describe('MovementForm — multicurrency USD with frozen PEN snapshot (spec 019)', () => {
  const userId = 'u-usd-019';
  let usdAccountId: string;

  beforeEach(async () => {
    await db.delete();
    await db.open();

    await new LocalProfileRepository().save({
      id: userId,
      usd_pen_rate_milli: 3800,
    });

    const catRepo = new LocalCategoryRepository();
    const bucket = await catRepo.saveDistributionCategory({
      id: '',
      user_id: userId,
      name: 'Deseos',
      percentage: 30,
      is_default: true,
      is_savings: false,
    });
    const subs = await catRepo.saveExpenseCategory({
      id: '',
      user_id: userId,
      distribution_category_id: bucket.id,
      name: 'Entretenimiento',
    });
    await catRepo.saveSubcategory({ id: '', category_id: subs.id, name: 'Suscripciones' });

    const accRepo = new LocalPaymentAccountRepository();
    await accRepo.ensureDefault(userId);
    const usdAccount = await accRepo.save({
      id: '',
      user_id: userId,
      name: 'Interbank USD',
      kind: 'debit',
      currency: 'USD',
      opening_balance: 50000, // US$ 500.00
    });
    usdAccountId = usdAccount.id;
  });

  it('shows US$ symbol, live PEN equivalent, freezes snapshot on save and keeps historical balance immutable', async () => {
    const onComplete = vi.fn();
    render(<MovementForm userId={userId} type="EXPENSE" onComplete={onComplete} onCancel={() => {}} />);

    const usdChip = await screen.findByText(/Interbank USD \(US\$\)/i);
    fireEvent.click(usdChip);

    fireEvent.change(screen.getByLabelText('Monto'), { target: { value: '100' } });

    const preview = await screen.findByTestId('usd-conversion-preview');
    expect(preview).toHaveTextContent('S/ 380.00');

    fireEvent.click(screen.getByRole('button', { name: /Guardar registro/i }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));

    const saved = await new LocalMovementRepository().getAll(userId);
    expect(saved).toHaveLength(1);
    expect(saved[0].account_id).toBe(usdAccountId);
    expect(saved[0].amount).toBe(10000);
    expect(saved[0].currency).toBe('USD');
    expect(saved[0].exchange_rate_milli).toBe(3800);
    expect(saved[0].base_amount_cents).toBe(38000);

    // Changing the user's reference rate later must NOT alter the frozen expense flow in PEN
    const accounts = await new LocalPaymentAccountRepository().getAll(userId);
    const distCats = await new LocalCategoryRepository().getDistributionCategories(userId);
    const balanceAt380 = calculateMonthBalance({
      month: saved[0].date,
      accounts,
      movements: saved,
      distributionCategories: distCats,
      usdPenRateMilli: 3800,
    });
    const balanceAt410 = calculateMonthBalance({
      month: saved[0].date,
      accounts,
      movements: saved,
      distributionCategories: distCats,
      usdPenRateMilli: 4100,
    });
    expect(balanceAt380.salio).toBe(38000);
    expect(balanceAt410.salio).toBe(38000);
  });
});
