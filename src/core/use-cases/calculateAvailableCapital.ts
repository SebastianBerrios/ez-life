import type { Movement, PaymentAccount } from '../domain/models/types';
import { calculateAccountBalances, calculateUnassignedBalance } from './calculateAccountBalances';
import { convertToBasePenCents, DEFAULT_USD_PEN_RATE_MILLI } from './convertMoneyCents';

/**
 * "Capital disponible" consolidated in base PEN cents: the sum of every payment account's
 * balance (converted to PEN when denominated in USD) plus the net of movements not attributed
 * to any account. Transfers between own accounts in the same currency net to zero.
 */
export function calculateAvailableCapital(
  accounts: PaymentAccount[],
  movements: Movement[],
  options: { includeArchived?: boolean; usdPenRateMilli?: number } = {},
): number {
  const includeArchived = options.includeArchived ?? true;
  const rateMilli = options.usdPenRateMilli ?? DEFAULT_USD_PEN_RATE_MILLI;
  const balances = calculateAccountBalances(accounts, movements);
  const accountsTotalPen = accounts
    .filter(a => !a.deleted_at && (includeArchived || !a.archived))
    .reduce((sum, a) => sum + convertToBasePenCents(balances[a.id] ?? 0, a.currency, rateMilli), 0);
  return accountsTotalPen + calculateUnassignedBalance(movements);
}
