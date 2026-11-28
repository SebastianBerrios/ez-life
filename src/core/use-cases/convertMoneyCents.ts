import { DomainError } from '../domain/errors/DomainError';
import type { CurrencyCode, Movement } from '../domain/models/types';

export const DEFAULT_CURRENCY: CurrencyCode = 'PEN';

/** Default USD -> PEN reference rate in integer thousandths (3750 = 3.750 PEN per 1 USD). */
export const DEFAULT_USD_PEN_RATE_MILLI = 3750;

const MIN_RATE_MILLI = 100; // 0.100
const MAX_RATE_MILLI = 50_000; // 50.000

export function isValidCurrencyCode(value: unknown): value is CurrencyCode {
  return value === 'PEN' || value === 'USD';
}

export function normalizeCurrency(currency?: CurrencyCode): CurrencyCode {
  return currency === 'USD' ? 'USD' : 'PEN';
}

export function currencySymbol(currency?: CurrencyCode): string {
  return normalizeCurrency(currency) === 'USD' ? 'US$' : 'S/';
}

export function validateExchangeRateMilli(rateMilli: number): void {
  if (!Number.isSafeInteger(rateMilli) || rateMilli < MIN_RATE_MILLI || rateMilli > MAX_RATE_MILLI) {
    throw new DomainError('Ingresa un tipo de cambio válido (por ejemplo, 3.750).');
  }
}

/**
 * Pure integer conversion from USD cents to PEN cents using an integer rate in thousandths
 * (`rateMilli`, e.g. 3750 = 3.750 PEN/USD). Rounds half away from zero without float drift.
 */
export function convertUsdCentsToPenCents(usdCents: number, rateMilli: number): number {
  if (!Number.isSafeInteger(usdCents)) {
    throw new DomainError('El monto en centavos debe ser un entero.');
  }
  validateExchangeRateMilli(rateMilli);
  if (usdCents === 0) return 0;
  const absPen = Math.floor((Math.abs(usdCents) * rateMilli + 500) / 1000);
  return usdCents < 0 ? -absPen : absPen;
}

/** Converts an amount in `currency` to base PEN integer cents. PEN amounts pass through unchanged. */
export function convertToBasePenCents(
  amountCents: number,
  currency: CurrencyCode | undefined,
  rateMilli: number = DEFAULT_USD_PEN_RATE_MILLI,
): number {
  if (normalizeCurrency(currency) === 'PEN') return amountCents;
  return convertUsdCentsToPenCents(amountCents, rateMilli);
}

/**
 * Returns the consolidated PEN integer cents for a movement.
 * Always honors the frozen historical `base_amount_cents` snapshot when present so
 * future exchange-rate edits never alter historical months (Constitution v3.0.0 Principio VIII).
 */
export function effectiveBaseAmountCents(
  movement: Pick<Movement, 'amount' | 'currency' | 'base_amount_cents' | 'exchange_rate_milli'>,
  fallbackRateMilli: number = DEFAULT_USD_PEN_RATE_MILLI,
): number {
  if (movement.base_amount_cents !== undefined && Number.isSafeInteger(movement.base_amount_cents)) {
    return movement.base_amount_cents;
  }
  if (movement.currency === 'USD') {
    return convertUsdCentsToPenCents(movement.amount, movement.exchange_rate_milli ?? fallbackRateMilli);
  }
  return movement.amount;
}

/**
 * Parses a decimal exchange rate string (up to 3 decimals, e.g. "3.75", "3,785", "4")
 * directly into integer thousandths without floating-point arithmetic.
 */
export function parseExchangeRateMilli(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  const match = cleaned.match(/^(\d{1,2})(?:\.(\d{1,3}))?$/);
  if (!match) {
    throw new DomainError('Ingresa un tipo de cambio válido con hasta 3 decimales (ej. 3.750).');
  }
  const whole = Number(match[1]);
  const fracPadded = (match[2] ?? '').padEnd(3, '0');
  const milli = whole * 1000 + Number(fracPadded);
  validateExchangeRateMilli(milli);
  return milli;
}

/** Formats integer thousandths (e.g. 3750) into "3.750" without float formatting. */
export function formatExchangeRateMilli(rateMilli: number): string {
  const safe = Number.isSafeInteger(rateMilli) && rateMilli > 0 ? rateMilli : DEFAULT_USD_PEN_RATE_MILLI;
  const whole = Math.floor(safe / 1000);
  const frac = String(safe % 1000).padStart(3, '0');
  return `${whole}.${frac}`;
}
