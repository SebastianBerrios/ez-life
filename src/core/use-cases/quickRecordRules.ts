import { DomainError } from '../domain/errors/DomainError';
import type { DistributionCategory, MovementType } from '../domain/models/types';

/** More expense categories than this render inside a scroll area instead of growing the form. */
export const MAX_INLINE_CATEGORIES = 8;

export function isLongCategoryList(count: number): boolean {
  return count > MAX_INLINE_CATEGORIES;
}

/** "Necesidades Básicas (50%)" — the bucket line shown under each expense category card. */
export function bucketLabel(bucket: Pick<DistributionCategory, 'name' | 'percentage'> | undefined): string {
  if (!bucket) return 'Sin distribución';
  return `${bucket.name} (${bucket.percentage}%)`;
}

export interface SharedToggleInput {
  /** The form is editing an existing movement. */
  editing: boolean;
  type: MovementType;
  isAdjustment: boolean;
  /** Number of shared spaces the user still belongs to. */
  activeSpaces: number;
}

/**
 * "¿Afecta al Espacio Compartido?" is only offered when creating a personal expense (never an
 * adjustment) and the user belongs to at least one shared space.
 */
export function canShareExpense({ editing, type, isAdjustment, activeSpaces }: SharedToggleInput): boolean {
  return !editing && type === 'EXPENSE' && !isAdjustment && activeSpaces >= 1;
}

export const NO_INCOME_SOURCE_VALUE = '__none__';

/**
 * Keeps an explicitly requested income source (edit or "Por registrar" prefill) when it still
 * exists, otherwise defaults to '' ("Sin fuente (ingreso puntual)").
 */
export function resolveInitialIncomeSourceId(
  requestedId: string | undefined,
  availableIds: readonly string[],
): string {
  if (requestedId && availableIds.includes(requestedId)) return requestedId;
  return '';
}

export interface MovementSelectionInput {
  type: MovementType;
  isAdjustment: boolean;
  expenseCategoryId?: string;
  incomeSourceId?: string;
}

/**
 * Checks required links before saving an expense so the form can explain what is missing next to
 * the field instead of failing at save time. Occasional incomes without an income source are valid.
 */
export function validateMovementSelection(input: MovementSelectionInput): void {
  if (input.isAdjustment) return;
  if (input.type === 'EXPENSE' && !input.expenseCategoryId) {
    throw new DomainError('Selecciona una categoría de gasto.');
  }
}
