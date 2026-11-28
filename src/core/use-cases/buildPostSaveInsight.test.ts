import { describe, expect, it } from 'vitest';
import { buildPostSaveInsight } from './buildPostSaveInsight';
import { evaluateNotifications } from './evaluateNotifications';
import { buildMonthlyReportSummary, buildExcelWorkbookData, buildExecutivePdfSummaryRows } from './buildMonthlyReportSummary';
import type { DistributionCategory, ExpenseCategory, Movement } from '../domain/models/types';

const now = new Date(2026, 10, 27, 12, 0);
const base = { created_at: now, updated_at: now };

const needs: DistributionCategory = { id: 'b-needs', user_id: 'u1', name: 'Necesidades', percentage: 50, is_default: true, is_savings: false, ...base };
const wants: DistributionCategory = { id: 'b-wants', user_id: 'u1', name: 'Deseos', percentage: 30, is_default: true, is_savings: false, ...base };
const food: ExpenseCategory = { id: 'c-food', user_id: 'u1', distribution_category_id: 'b-needs', name: 'Alimentación', monthly_limit: 40000, ...base };

describe('buildPostSaveInsight (spec 017 FR-003)', () => {
  it('reports category monthly limit progress when configured', () => {
    const msg = buildPostSaveInsight({
      savedAmountCents: 2500,
      type: 'EXPENSE',
      category: food,
      bucket: needs,
      categorySpentCents: 18000,
      bucketSpentCents: 50000,
      bucketBudgetCents: 150000,
    });
    expect(msg).toBe('Guardado · llevas S/ 180.00 de S/ 400.00 en Alimentación.');
  });

  it('reports exceeded category limit clearly', () => {
    const msg = buildPostSaveInsight({
      savedAmountCents: 5000,
      type: 'EXPENSE',
      category: food,
      bucket: needs,
      categorySpentCents: 45000,
      bucketSpentCents: 60000,
      bucketBudgetCents: 150000,
    });
    expect(msg).toBe('Guardado · superaste por S/ 50.00 tu límite en Alimentación.');
  });

  it('falls back to 50/30/20 bucket remaining when category has no explicit limit', () => {
    const msg = buildPostSaveInsight({
      savedAmountCents: 2500,
      type: 'EXPENSE',
      category: { ...food, monthly_limit: undefined },
      bucket: wants,
      categorySpentCents: 10000,
      bucketSpentCents: 40000,
      bucketBudgetCents: 90000,
    });
    expect(msg).toBe('Guardado · te quedan S/ 500.00 en Deseos este mes.');
  });
});

describe('category limit notifications in single pipeline (spec 017 FR-005, Principio XI)', () => {
  const baseParams = {
    userId: 'u1',
    now,
    budgetedCategories: [],
    spentByBucketId: {},
    savingsGoals: [],
    debts: [],
    sharedMovements: [],
    habitsPendingToday: [],
    goals: [],
    tasks: [],
    notificationHour: undefined,
    existingNotifications: [],
  };

  it('emits category_limit_80 once at >=80% and category_limit_100 at >=100%', () => {
    const at80 = evaluateNotifications({
      ...baseParams,
      expenseCategories: [food],
      spentByCategoryId: { 'c-food': 32000 },
    });
    expect(at80).toHaveLength(1);
    expect(at80[0].type).toBe('category_limit_80');
    expect(at80[0].related_id).toBe('c-food');
    expect(at80[0].cycle_key).toBe('2026-11');

    const at100 = evaluateNotifications({
      ...baseParams,
      expenseCategories: [food],
      spentByCategoryId: { 'c-food': 41000 },
    });
    expect(at100).toHaveLength(1);
    expect(at100[0].type).toBe('category_limit_100');

    const deduped = evaluateNotifications({
      ...baseParams,
      expenseCategories: [food],
      spentByCategoryId: { 'c-food': 41000 },
      existingNotifications: [{ ...at100[0], id: 'n1', ...base }],
    });
    expect(deduped).toHaveLength(0);
  });
});

describe('buildMonthlyReportSummary & Excel workbook data (spec 017 FR-006)', () => {
  const movements: Movement[] = [
    { id: 'm1', user_id: 'u1', type: 'INCOME', amount: 300000, date: new Date(2026, 10, 5, 9, 0), is_recurring: false, description: 'Sueldo', ...base },
    { id: 'm2', user_id: 'u1', type: 'EXPENSE', amount: 35000, date: new Date(2026, 10, 10, 13, 0), is_recurring: false, distribution_category_id: 'b-needs', expense_category_id: 'c-food', description: 'Supermercado', ...base },
    { id: 'm3', user_id: 'u1', type: 'EXPENSE', amount: 15000, date: new Date(2026, 9, 15, 13, 0), is_recurring: false, distribution_category_id: 'b-needs', expense_category_id: 'c-food', description: 'Mes anterior', ...base },
  ];

  it('filters by period and produces 3 worksheets + executive PDF summary rows', () => {
    const current = buildMonthlyReportSummary({
      movements,
      period: 'current_month',
      now,
      expectedIncomeCents: 300000,
      distributionCategories: [needs, wants],
      expenseCategories: [food],
    });
    expect(current.movements).toHaveLength(2);
    expect(current.incomeCents).toBe(300000);
    expect(current.expenseCents).toBe(35000);
    expect(current.netCents).toBe(265000);
    expect(current.savingsRatePercent).toBe(88);
    expect(current.topCategories[0]).toMatchObject({ name: 'Alimentación', spentCents: 35000, monthlyLimitCents: 40000 });

    const workbook = buildExcelWorkbookData(current, { categoryNames: { 'c-food': 'Alimentación' } });
    expect(workbook.sheets).toEqual(['Resumen', 'Regla 50-30-20', 'Movimientos']);
    expect(workbook.data).toHaveLength(3);

    const pdfRows = buildExecutivePdfSummaryRows(current);
    expect(pdfRows[0]).toEqual(['Ingresos', 'S/ 3000,00']);
  });
});
