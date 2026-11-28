import { describe, expect, it } from 'vitest';
import { parseNaturalMovement, type NaturalMovementContext } from './parseNaturalMovement';
import type { ExpenseCategory, IncomeSource, PaymentAccount } from '../domain/models/types';

const now = new Date(2026, 10, 27, 12, 0);
const base = { created_at: now, updated_at: now };

const accounts: PaymentAccount[] = [
  { id: 'acc-cash', user_id: 'u1', name: 'Efectivo', kind: 'cash', opening_balance: 0, ...base },
  { id: 'acc-yape', user_id: 'u1', name: 'Yape', kind: 'debit', opening_balance: 0, ...base },
  { id: 'acc-bcp', user_id: 'u1', name: 'BCP Débito', kind: 'debit', opening_balance: 0, ...base },
  { id: 'acc-plin', user_id: 'u1', name: 'Plin', kind: 'debit', opening_balance: 0, ...base },
];

const expenseCategories: ExpenseCategory[] = [
  { id: 'cat-food', user_id: 'u1', distribution_category_id: 'b-needs', name: 'Alimentación', ...base },
  { id: 'cat-trans', user_id: 'u1', distribution_category_id: 'b-needs', name: 'Transporte', ...base },
  { id: 'cat-fun', user_id: 'u1', distribution_category_id: 'b-wants', name: 'Entretenimiento', ...base },
];

const incomeSources: IncomeSource[] = [
  { id: 'inc-sueldo', user_id: 'u1', name: 'Sueldo', amount: 300000, ...base },
  { id: 'inc-free', user_id: 'u1', name: 'Freelance', amount: 100000, ...base },
];

const context: NaturalMovementContext = { now, accounts, expenseCategories, incomeSources };

describe('parseNaturalMovement (spec 017 FR-001)', () => {
  it('parses shorthand Peruvian expense "25 almuerzo yape" into integer cents, account, category and clean description', () => {
    const parsed = parseNaturalMovement('25 almuerzo yape', context);
    expect(parsed.type).toBe('EXPENSE');
    expect(parsed.amountCents).toBe(2500);
    expect(parsed.accountId).toBe('acc-yape');
    expect(parsed.expenseCategoryId).toBe('cat-food');
    expect(parsed.description).toBe('Almuerzo');
  });

  it('parses full Spanish phrase with S/ decimals and relative date "ayer"', () => {
    const parsed = parseNaturalMovement('Gasté S/ 14.50 en taxi con efectivo ayer', context);
    expect(parsed.type).toBe('EXPENSE');
    expect(parsed.amountCents).toBe(1450);
    expect(parsed.accountId).toBe('acc-cash');
    expect(parsed.expenseCategoryId).toBe('cat-trans');
    expect(parsed.description).toBe('Taxi');
    expect(parsed.date?.getDate()).toBe(26);
  });

  it('parses income phrases with comma decimals and matches income source', () => {
    const parsed = parseNaturalMovement('Recibí 2,500.75 de sueldo en bcp', context);
    expect(parsed.type).toBe('INCOME');
    expect(parsed.amountCents).toBe(250075);
    expect(parsed.accountId).toBe('acc-bcp');
    expect(parsed.incomeSourceId).toBe('inc-sueldo');
  });

  it('parses transfers between two accounts', () => {
    const parsed = parseNaturalMovement('Transferí 300 soles bcp a plin', context);
    expect(parsed.type).toBe('TRANSFER');
    expect(parsed.amountCents).toBe(30000);
    expect(parsed.accountId).toBe('acc-bcp');
    expect(parsed.toAccountId).toBe('acc-plin');
  });

  it('handles text without amount gracefully without throwing', () => {
    const parsed = parseNaturalMovement('cine con amigos', context);
    expect(parsed.amountCents).toBeUndefined();
    expect(parsed.expenseCategoryId).toBe('cat-fun');
    expect(parsed.description).toBe('Cine con amigos');
  });
});
