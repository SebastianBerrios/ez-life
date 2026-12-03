import { uuidv7 } from 'uuidv7';
import { db } from '../../db/db';
import { DomainError } from '../../../core/domain/errors/DomainError';
import type { MovementRecurrence, UUID } from '../../../core/domain/models/types';
import type { IMovementRecurrenceRepository } from '../../../core/domain/repositories/IRepositories';
import { parseDayOfMonth } from '../../../core/use-cases/parseDayOfMonth';
import { validateMovementAmount } from '../../../core/use-cases/validateMovementAmount';

function currentMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export class LocalMovementRecurrenceRepository implements IMovementRecurrenceRepository {
  async getAll(userId: UUID): Promise<MovementRecurrence[]> {
    const rows = await db.movement_recurrences.where('user_id').equals(userId).filter(r => !r.deleted_at).toArray();
    return rows.sort((a, b) => a.day_of_month - b.day_of_month || (a.description ?? '').localeCompare(b.description ?? ''));
  }

  async save(rule: Omit<MovementRecurrence, 'created_at' | 'updated_at'>): Promise<MovementRecurrence> {
    if (rule.type !== 'INCOME' && rule.type !== 'EXPENSE') {
      throw new DomainError('Solo puedes programar ingresos o gastos recurrentes.');
    }
    validateMovementAmount(rule.amount);
    const parsedDay = parseDayOfMonth(String(rule.day_of_month));
    if (parsedDay === undefined) {
      throw new DomainError('Ingresa un día del mes entre 1 y 31.');
    }
    const description = rule.description?.trim();
    if (!description) {
      throw new DomainError('Ingresa un concepto para este movimiento mensual.');
    }

    const now = new Date();
    const id = rule.id || uuidv7();
    const existing = await db.movement_recurrences.get(id);
    if (existing && existing.user_id !== rule.user_id) {
      throw new DomainError('La regla pertenece a otra cuenta.');
    }

    const saved: MovementRecurrence = {
      ...(existing ?? {}),
      ...rule,
      id,
      description,
      is_recurring: true,
      day_of_month: parsedDay,
      activated_month: rule.activated_month || existing?.activated_month || currentMonthKey(now),
      date: rule.date ?? existing?.date ?? now,
      active: rule.active ?? existing?.active ?? true,
      created_at: existing?.created_at ?? now,
      updated_at: now,
      deleted_at: undefined,
    };
    await db.movement_recurrences.put(saved);
    return saved;
  }

  async toggleActive(id: UUID, active: boolean): Promise<void> {
    const existing = await db.movement_recurrences.get(id);
    if (!existing || existing.deleted_at) return;
    await db.movement_recurrences.put({
      ...existing,
      active,
      updated_at: new Date(),
    });
  }

  async delete(id: UUID): Promise<void> {
    const existing = await db.movement_recurrences.get(id);
    if (!existing || existing.deleted_at) return;
    const now = new Date();
    await db.movement_recurrences.put({
      ...existing,
      deleted_at: now,
      updated_at: now,
    });
  }

  /**
   * Converts legacy recurring movements (created before recurrence rules existed)
   * into `movement_recurrences` rules without ever generating new occurrences
   * (FR-014, FR-018). Already-generated occurrences remain untouched.
   */
  async adoptLegacySources(userId: string): Promise<void> {
    await db.transaction('rw', [db.movements, db.movement_recurrences, db.sync_queue], async () => {
      // Preserve old recurring entries by their own IDs, never by names/amounts.
      const all = await db.movements.where('user_id').equals(userId).toArray();
      for (const source of all.filter(row => row.is_recurring && !row.recurrence_rule_id && !row.deleted_at)) {
        const month = `${source.date.getFullYear()}-${String(source.date.getMonth() + 1).padStart(2, '0')}`;
        await db.movement_recurrences.put({
          ...source,
          active: true,
          day_of_month: source.date.getDate(),
          activated_month: month,
        });
        await db.movements.put({
          ...source,
          recurrence_rule_id: source.id,
          recurrence_month: month,
        });
      }
    });
  }
}
