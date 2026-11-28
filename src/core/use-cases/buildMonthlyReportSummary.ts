import type { DistributionCategory, ExpenseCategory, Movement } from '../domain/models/types';
import { calculateMonthlyCycle } from './calculateMonthlyCycle';
import { calculateBudgets } from './calculateBudgets';
import { calculateSpentByBucket } from './calculateCategoryBreakdown';
import { shiftMonth } from './calendar';
import { effectiveBaseAmountCents } from './convertMoneyCents';
import { formatAmountLatam, formatDateLatam, formatTimeLatam, movementTypeLabel, type ExportLookups } from './exportMovements';

export type ReportPeriod = 'current_month' | 'previous_month' | 'all';

export interface TopCategoryRow {
  categoryId: string;
  name: string;
  spentCents: number;
  sharePercent: number;
  monthlyLimitCents?: number;
}

export interface ReportBucketRow {
  id: string;
  name: string;
  percentage: number;
  budgetCents: number;
  spentCents: number;
  remainingCents: number;
  usedPercent: number;
}

export interface MonthlyReportSummary {
  period: ReportPeriod;
  periodLabel: string;
  movements: Movement[];
  incomeCents: number;
  expenseCents: number;
  transferCents: number;
  netCents: number;
  savingsRatePercent: number | null;
  buckets: ReportBucketRow[];
  topCategories: TopCategoryRow[];
}

const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

function monthLabel(date: Date): string {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function filterMovementsByReportPeriod(movements: Movement[], period: ReportPeriod, now: Date): Movement[] {
  const active = movements.filter(m => !m.deleted_at);
  if (period === 'all') {
    return [...active].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }
  const target = period === 'current_month' ? shiftMonth(now, 0) : shiftMonth(now, -1);
  const [start, end] = calculateMonthlyCycle(target);
  return active
    .filter(m => {
      const time = new Date(m.date).getTime();
      return time >= start.getTime() && time <= end.getTime();
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

/**
 * Pure report aggregator for executive PDF and multi-sheet Excel exports (spec 017 US3).
 */
export function buildMonthlyReportSummary(params: {
  movements: Movement[];
  period: ReportPeriod;
  now: Date;
  expectedIncomeCents: number;
  distributionCategories: DistributionCategory[];
  expenseCategories: ExpenseCategory[];
}): MonthlyReportSummary {
  const { movements, period, now, expectedIncomeCents, distributionCategories, expenseCategories } = params;
  const filtered = filterMovementsByReportPeriod(movements, period, now);

  let incomeCents = 0;
  let expenseCents = 0;
  let transferCents = 0;
  const spentByCategory = new Map<string, number>();

  for (const m of filtered) {
    const baseAmount = effectiveBaseAmountCents(m);
    if (m.type === 'INCOME') incomeCents += baseAmount;
    else if (m.type === 'EXPENSE') {
      expenseCents += baseAmount;
      if (!m.is_adjustment && m.expense_category_id) {
        spentByCategory.set(m.expense_category_id, (spentByCategory.get(m.expense_category_id) ?? 0) + baseAmount);
      }
    } else if (m.type === 'TRANSFER') {
      transferCents += baseAmount;
    }
  }

  const netCents = incomeCents - expenseCents;
  const savingsRatePercent = incomeCents > 0 ? Math.round((netCents * 100) / incomeCents) : null;

  const budgets = calculateBudgets(expectedIncomeCents, distributionCategories);
  const spentByBucket = calculateSpentByBucket(filtered, distributionCategories);
  const buckets: ReportBucketRow[] = [...budgets]
    .sort((a, b) => b.percentage - a.percentage)
    .map(b => {
      const spent = spentByBucket[b.id] ?? 0;
      return {
        id: b.id,
        name: b.name,
        percentage: b.percentage,
        budgetCents: b.budget,
        spentCents: spent,
        remainingCents: b.budget - spent,
        usedPercent: b.budget > 0 ? Math.round((spent * 100) / b.budget) : 0,
      };
    });

  const catById = new Map(expenseCategories.map(c => [c.id, c]));
  const totalCategorized = Array.from(spentByCategory.values()).reduce((sum, v) => sum + v, 0);
  const topCategories: TopCategoryRow[] = Array.from(spentByCategory.entries())
    .map(([categoryId, spent]) => {
      const cat = catById.get(categoryId);
      return {
        categoryId,
        name: cat?.name ?? 'Sin categoría',
        spentCents: spent,
        sharePercent: totalCategorized > 0 ? Math.round((spent * 100) / totalCategorized) : 0,
        monthlyLimitCents: cat?.monthly_limit,
      };
    })
    .sort((a, b) => b.spentCents - a.spentCents);

  const periodLabel =
    period === 'current_month'
      ? monthLabel(shiftMonth(now, 0))
      : period === 'previous_month'
        ? monthLabel(shiftMonth(now, -1))
        : 'Todo el historial';

  return {
    period,
    periodLabel,
    movements: filtered,
    incomeCents,
    expenseCents,
    transferCents,
    netCents,
    savingsRatePercent,
    buckets,
    topCategories,
  };
}

export interface ExcelCell {
  value: string | number;
  type?: StringConstructor | NumberConstructor;
  fontWeight?: 'bold';
  format?: string;
}

/**
 * Produces 3 pure worksheet tables ("Resumen", "Regla 50-30-20", "Movimientos")
 * ready for `write-excel-file` without coupling business logic to the Excel library.
 */
export function buildExcelWorkbookData(summary: MonthlyReportSummary, lookups: ExportLookups = {}): {
  sheets: string[];
  data: ExcelCell[][][];
} {
  const resumenSheet: ExcelCell[][] = [
    [{ value: 'Reporte financiero · ez-life', fontWeight: 'bold' }, { value: summary.periodLabel }],
    [],
    [{ value: 'Indicador', fontWeight: 'bold' }, { value: 'Monto (PEN)', fontWeight: 'bold' }],
    [{ value: 'Ingresos' }, { value: summary.incomeCents / 100, type: Number, format: '#,##0.00' }],
    [{ value: 'Egresos' }, { value: summary.expenseCents / 100, type: Number, format: '#,##0.00' }],
    [{ value: 'Balance neto' }, { value: summary.netCents / 100, type: Number, format: '#,##0.00' }],
    [{ value: 'Transferencias' }, { value: summary.transferCents / 100, type: Number, format: '#,##0.00' }],
    [{ value: 'Tasa de ahorro (%)' }, { value: summary.savingsRatePercent !== null ? `${summary.savingsRatePercent}%` : '—' }],
    [],
    [
      { value: 'Top categorías de gasto', fontWeight: 'bold' },
      { value: 'Gastado (PEN)', fontWeight: 'bold' },
      { value: 'Participación', fontWeight: 'bold' },
      { value: 'Límite mensual (PEN)', fontWeight: 'bold' },
    ],
    ...summary.topCategories.map((cat): ExcelCell[] => [
      { value: cat.name },
      { value: cat.spentCents / 100, type: Number, format: '#,##0.00' },
      { value: `${cat.sharePercent}%` },
      cat.monthlyLimitCents ? { value: cat.monthlyLimitCents / 100, type: Number, format: '#,##0.00' } : { value: '—' },
    ]),
  ];

  const ruleSheet: ExcelCell[][] = [
    [
      { value: 'Bloque', fontWeight: 'bold' },
      { value: '% Objetivo', fontWeight: 'bold' },
      { value: 'Presupuesto (PEN)', fontWeight: 'bold' },
      { value: 'Gastado (PEN)', fontWeight: 'bold' },
      { value: 'Disponible (PEN)', fontWeight: 'bold' },
      { value: '% Usado', fontWeight: 'bold' },
    ],
    ...summary.buckets.map((b): ExcelCell[] => [
      { value: b.name },
      { value: `${b.percentage}%` },
      { value: b.budgetCents / 100, type: Number, format: '#,##0.00' },
      { value: b.spentCents / 100, type: Number, format: '#,##0.00' },
      { value: b.remainingCents / 100, type: Number, format: '#,##0.00' },
      { value: `${b.usedPercent}%` },
    ]),
  ];

  const accountNames = lookups.accountNames ?? {};
  const categoryNames = lookups.categoryNames ?? {};
  const movementsSheet: ExcelCell[][] = [
    [
      { value: 'Fecha', fontWeight: 'bold' },
      { value: 'Hora', fontWeight: 'bold' },
      { value: 'Tipo', fontWeight: 'bold' },
      { value: 'Cuenta', fontWeight: 'bold' },
      { value: 'Categoría', fontWeight: 'bold' },
      { value: 'Monto (PEN)', fontWeight: 'bold' },
      { value: 'Descripción', fontWeight: 'bold' },
    ],
    ...summary.movements.map((m): ExcelCell[] => {
      const from = m.account_id ? accountNames[m.account_id] ?? '' : '';
      const to = m.to_account_id ? accountNames[m.to_account_id] ?? '' : '';
      const account = m.type === 'TRANSFER' && (from || to) ? `${from} -> ${to}` : from;
      const catId = m.type === 'EXPENSE' ? m.expense_category_id : m.type === 'INCOME' ? m.income_source_id : undefined;
      const category = catId ? categoryNames[catId] ?? '' : '';
      const baseAmount = effectiveBaseAmountCents(m);
      const currencyNote = m.currency === 'USD' ? ` (${formatAmountLatam(m.amount, 'USD')})` : '';
      return [
        { value: formatDateLatam(m.date) },
        { value: formatTimeLatam(m.date) },
        { value: movementTypeLabel(m.type) },
        { value: account || '-' },
        { value: category || '-' },
        { value: baseAmount / 100, type: Number, format: '#,##0.00' },
        { value: `${m.description ?? ''}${currencyNote}`.trim() },
      ];
    }),
  ];

  return {
    sheets: ['Resumen', 'Regla 50-30-20', 'Movimientos'],
    data: [resumenSheet, ruleSheet, movementsSheet],
  };
}

/** Formats concise summary table rows for the executive PDF header section. */
export function buildExecutivePdfSummaryRows(summary: MonthlyReportSummary): string[][] {
  return [
    ['Ingresos', formatAmountLatam(summary.incomeCents)],
    ['Egresos', formatAmountLatam(summary.expenseCents)],
    ['Balance neto', formatAmountLatam(summary.netCents)],
    ['Transferencias', formatAmountLatam(summary.transferCents)],
    ['Tasa de ahorro', summary.savingsRatePercent !== null ? `${summary.savingsRatePercent}%` : '—'],
  ];
}
