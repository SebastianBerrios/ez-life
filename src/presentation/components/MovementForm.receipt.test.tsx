import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from '../../infrastructure/db/db';
import { LocalCategoryRepository } from '../../infrastructure/repositories/local/LocalCategoryRepository';
import { LocalPaymentAccountRepository } from '../../infrastructure/repositories/local/LocalPaymentAccountRepository';
import { LocalMovementRepository } from '../../infrastructure/repositories/local/LocalMovementRepository';
import MovementForm from './MovementForm';

const { extractMock, consumeMock } = vi.hoisted(() => ({
  extractMock: vi.fn(),
  consumeMock: vi.fn(),
}));

vi.mock('../../infrastructure/ocr/receiptOcrClient', async () => {
  const actual = await vi.importActual<typeof import('../../infrastructure/ocr/receiptOcrClient')>(
    '../../infrastructure/ocr/receiptOcrClient',
  );
  return {
    ...actual,
    extractTextFromReceiptImage: extractMock,
    consumeSharedReceiptFromInbox: consumeMock,
  };
});

describe('MovementForm — receipt OCR & offline fallback (spec 018)', () => {
  const userId = 'u-receipt-018';
  let yapeAccountId: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    consumeMock.mockResolvedValue(null);
    await db.delete();
    await db.open();

    const catRepo = new LocalCategoryRepository();
    const bucket = await catRepo.saveDistributionCategory({
      id: '',
      user_id: userId,
      name: 'Necesidades',
      percentage: 50,
      is_default: true,
      is_savings: false,
    });
    const food = await catRepo.saveExpenseCategory({
      id: '',
      user_id: userId,
      distribution_category_id: bucket.id,
      name: 'Alimentación',
    });
    await catRepo.saveSubcategory({ id: '', category_id: food.id, name: 'Restaurantes' });

    const accRepo = new LocalPaymentAccountRepository();
    await accRepo.ensureDefault(userId);
    const yape = await accRepo.save({
      id: '',
      user_id: userId,
      name: 'Yape',
      kind: 'debit',
      opening_balance: 50000,
    });
    yapeAccountId = yape.id;

    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock-receipt'),
      revokeObjectURL: vi.fn(),
    });
  });

  it('prefills amount, account, category and description from a Yape screenshot via client-side OCR', async () => {
    extractMock.mockResolvedValue(`
      ¡Yapeaste!
      S/ 28.50
      CARLOS MENDOZA
      Mensaje: Almuerzo menu
      27 nov. 2026 - 01:15 p. m.
    `);

    const onComplete = vi.fn();
    render(<MovementForm userId={userId} type="EXPENSE" onComplete={onComplete} onCancel={() => {}} />);

    await screen.findByText('Yape');

    const fileInput = screen.getByLabelText('Seleccionar captura o boleta');
    const file = new File(['fake-png'], 'yape.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByLabelText('Monto')).toHaveValue('28.50');
    });
    expect(screen.getByAltText('Vista previa del comprobante')).toBeInTheDocument();
    expect(screen.getByLabelText(/Concepto \/ descripción/i)).toHaveValue('Carlos Mendoza · Almuerzo menu');

    // Never auto-saves: movement only exists after user confirms
    expect(await new LocalMovementRepository().getAll(userId)).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: /Guardar registro/i }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));

    const saved = await new LocalMovementRepository().getAll(userId);
    expect(saved).toHaveLength(1);
    expect(saved[0].amount).toBe(2850);
    expect(saved[0].account_id).toBe(yapeAccountId);
  });

  it('degrades gracefully offline by keeping the receipt preview visible for manual entry', async () => {
    extractMock.mockRejectedValue(new Error('Network unavailable'));

    const onComplete = vi.fn();
    render(<MovementForm userId={userId} type="EXPENSE" onComplete={onComplete} onCancel={() => {}} />);

    await screen.findByText('Yape');

    const fileInput = screen.getByLabelText('Seleccionar captura o boleta');
    const file = new File(['fake-png'], 'boleta.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await screen.findByText(/sin conexión/i);
    expect(screen.getByAltText('Vista previa del comprobante')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Monto'), { target: { value: '19.90' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar registro/i }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    const saved = await new LocalMovementRepository().getAll(userId);
    expect(saved).toHaveLength(1);
    expect(saved[0].amount).toBe(1990);
  });
});
