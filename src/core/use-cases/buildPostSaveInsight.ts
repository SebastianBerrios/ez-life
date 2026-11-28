import type { DistributionCategory, ExpenseCategory, Movement } from '../domain/models/types';
import { formatMoney } from './formatMoney';

export interface PostSaveInsightInput {
  savedAmountCents: number;
  type: Movement['type'];
  category?: ExpenseCategory;
  bucket?: DistributionCategory;
  /** Total spent in this category during the movement's month INCLUDING the saved movement. */
  categorySpentCents: number;
  /** Total spent in this bucket during the movement's month INCLUDING the saved movement. */
  bucketSpentCents: number;
  /** Budget allocated to this bucket for the month (0 if expected income is not configured). */
  bucketBudgetCents: number;
}

/**
 * Pure post-save contextual feedback (spec 017 US1) in calm, neutral Latin American Spanish.
 * Prioritizes explicit category monthly limits when configured, falling back to 50/30/20 bucket status.
 */
export function buildPostSaveInsight(input: PostSaveInsightInput): string {
  if (input.type !== 'EXPENSE') {
    return 'Registro guardado';
  }

  if (input.category?.monthly_limit && input.category.monthly_limit > 0) {
    const limit = input.category.monthly_limit;
    const spent = input.categorySpentCents;
    if (spent > limit) {
      return `Guardado · superaste por ${formatMoney(spent - limit)} tu límite en ${input.category.name}.`;
    }
    return `Guardado · llevas ${formatMoney(spent)} de ${formatMoney(limit)} en ${input.category.name}.`;
  }

  if (input.bucket && input.bucketBudgetCents > 0) {
    const remaining = input.bucketBudgetCents - input.bucketSpentCents;
    if (remaining < 0) {
      return `Guardado · superaste por ${formatMoney(Math.abs(remaining))} tu presupuesto en ${input.bucket.name}.`;
    }
    return `Guardado · te quedan ${formatMoney(remaining)} en ${input.bucket.name} este mes.`;
  }

  return 'Registro guardado';
}
