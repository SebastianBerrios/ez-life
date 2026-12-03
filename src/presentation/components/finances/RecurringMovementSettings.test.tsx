import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import RecurringMovementSettings from './RecurringMovementSettings';
import { db } from '../../../infrastructure/db/db';
import { LocalMovementRecurrenceRepository } from '../../../infrastructure/repositories/local/LocalMovementRecurrenceRepository';

const U = 'u-rec';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('RecurringMovementSettings', () => {
  it('creates, pauses/activates, and deletes a monthly recurring movement', async () => {
    const user = userEvent.setup();
    render(<RecurringMovementSettings userId={U} />);

    expect(await screen.findByText('Todavía no tienes movimientos mensuales programados.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nuevo movimiento mensual' }));
    await user.click(screen.getByRole('tab', { name: 'Ingreso' }));
    await user.type(screen.getByLabelText('Concepto'), 'Alquiler cochera');
    await user.type(screen.getByLabelText('Monto'), '250');
    await user.type(screen.getByLabelText('Día del mes'), '5');
    await user.click(screen.getByRole('button', { name: 'Agregar mensual' }));

    expect(await screen.findByText('Alquiler cochera')).toBeInTheDocument();
    expect(screen.getByText('Día 5')).toBeInTheDocument();
    expect(screen.getByText('Ingreso')).toBeInTheDocument();

    // Pause and reactivate
    await user.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(await screen.findByText('Pausado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Activar' }));
    await waitFor(() => expect(screen.queryByText('Pausado')).not.toBeInTheDocument());

    // Delete with confirmation
    await user.click(screen.getByRole('button', { name: 'Eliminar Alquiler cochera' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(screen.queryByText('Alquiler cochera')).not.toBeInTheDocument());
    expect(await new LocalMovementRecurrenceRepository().getAll(U)).toHaveLength(0);
  });
});
