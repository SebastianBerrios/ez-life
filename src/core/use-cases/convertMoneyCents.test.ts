import { describe, expect, it } from 'vitest';
import {
  convertToBasePenCents,
  convertUsdCentsToPenCents,
  currencySymbol,
  DEFAULT_USD_PEN_RATE_MILLI,
  effectiveBaseAmountCents,
  formatExchangeRateMilli,
  normalizeCurrency,
  parseExchangeRateMilli,
} from './convertMoneyCents';

describe('convertMoneyCents (spec 019 — Constitution v3.0.0 Principio VIII)', () => {
  it('converts USD cents to PEN cents with exact integer half-away-from-zero rounding', () => {
    expect(convertUsdCentsToPenCents(10000, 3750)).toBe(37500); // US$ 100.00 -> S/ 375.00
    expect(convertUsdCentsToPenCents(100, 3755)).toBe(376); // 100 * 3.755 = 375.5 -> 376
    expect(convertUsdCentsToPenCents(-100, 3755)).toBe(-376);
    expect(convertUsdCentsToPenCents(0, 3750)).toBe(0);
    expect(convertToBasePenCents(2500, 'PEN', 3750)).toBe(2500);
    expect(convertToBasePenCents(2500, undefined, 3750)).toBe(2500);
  });

  it('parses and formats integer milli exchange rates without floats', () => {
    expect(parseExchangeRateMilli('3.75')).toBe(3750);
    expect(parseExchangeRateMilli('3,785')).toBe(3785);
    expect(parseExchangeRateMilli('4')).toBe(4000);
    expect(formatExchangeRateMilli(3750)).toBe('3.750');
    expect(formatExchangeRateMilli(4005)).toBe('4.005');
    expect(() => parseExchangeRateMilli('0')).toThrow();
    expect(() => parseExchangeRateMilli('-3.75')).toThrow();
    expect(() => parseExchangeRateMilli('3.7555')).toThrow();
    expect(() => parseExchangeRateMilli('abc')).toThrow();
  });

  it('preserves frozen historical base_amount_cents even when fallback rate changes', () => {
    const usdMovement = {
      amount: 10000,
      currency: 'USD' as const,
      exchange_rate_milli: 3700,
      base_amount_cents: 37000,
    };
    // Even if today's rate jumps to 4.100, the historical movement stays frozen at S/ 370.00
    expect(effectiveBaseAmountCents(usdMovement, 4100)).toBe(37000);

    // Without frozen base_amount_cents, falls back to its own exchange_rate_milli or default
    expect(effectiveBaseAmountCents({ amount: 10000, currency: 'USD' }, DEFAULT_USD_PEN_RATE_MILLI)).toBe(37500);
    expect(effectiveBaseAmountCents({ amount: 2500 })).toBe(2500);
  });

  it('normalizes currency codes and symbols with PEN default', () => {
    expect(normalizeCurrency(undefined)).toBe('PEN');
    expect(normalizeCurrency('PEN')).toBe('PEN');
    expect(normalizeCurrency('USD')).toBe('USD');
    expect(currencySymbol(undefined)).toBe('S/');
    expect(currencySymbol('USD')).toBe('US$');
  });
});
