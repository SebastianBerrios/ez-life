import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { HIDE_AMOUNTS_STORAGE_KEY, useHideAmounts } from './useHideAmounts';
import { maskMoneyText, MASKED_AMOUNT } from '../../core/use-cases/formatMoney';
import { Money } from '@/components/ui/money';

function Probe({ label }: { label: string }) {
  const { hidden, toggle } = useHideAmounts();
  return (
    <div>
      <span data-testid={`state-${label}`}>{hidden ? 'hidden' : 'visible'}</span>
      <button type="button" onClick={toggle}>{`toggle-${label}`}</button>
      <Money cents={125050} hidden={hidden} data-testid={`money-${label}`} />
    </div>
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe('useHideAmounts cross-view sync and masking (spec 015 FR-010)', () => {
  it('synchronizes hidden state live across multiple mounted views and persists in localStorage', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Probe label="resumen" />
        <Probe label="finanzas" />
      </>,
    );

    expect(screen.getByTestId('state-resumen')).toHaveTextContent('visible');
    expect(screen.getByTestId('state-finanzas')).toHaveTextContent('visible');
    expect(screen.getByTestId('money-finanzas')).toHaveTextContent(/1,250\.50/);

    await user.click(screen.getByRole('button', { name: 'toggle-resumen' }));

    expect(screen.getByTestId('state-resumen')).toHaveTextContent('hidden');
    expect(screen.getByTestId('state-finanzas')).toHaveTextContent('hidden');
    expect(screen.getByTestId('money-finanzas')).toHaveTextContent(MASKED_AMOUNT);
    expect(localStorage.getItem(HIDE_AMOUNTS_STORAGE_KEY)).toBe('1');
  });

  it('masks all PEN monetary amounts inside natural-language phrases', () => {
    expect(maskMoneyText('Llevas S/ 130.00 de S/ 630.00 en deseos')).toBe('Llevas •••• de •••• en deseos');
    expect(maskMoneyText('Ana te debe S/ 40')).toBe('Ana te debe ••••');
    expect(maskMoneyText('Te faltan 8 cuotas · próxima el 15')).toBe('Te faltan 8 cuotas · próxima el 15');
  });
});
