-- Spec 019: Multicurrency PEN & USD support (Constitution v3.0.0 Principio VIII)
-- All columns are additive and nullable; absence of currency always defaults to 'PEN'.
-- All monetary values remain integer cents; exchange rates are integer thousandths (milli).

ALTER TABLE ez_life.profiles
  ADD COLUMN IF NOT EXISTS default_currency text CHECK (default_currency IN ('PEN', 'USD')),
  ADD COLUMN IF NOT EXISTS usd_pen_rate_milli integer CHECK (usd_pen_rate_milli IS NULL OR usd_pen_rate_milli > 0);

ALTER TABLE ez_life.payment_accounts
  ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('PEN', 'USD'));

ALTER TABLE ez_life.movements
  ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('PEN', 'USD')),
  ADD COLUMN IF NOT EXISTS exchange_rate_milli integer CHECK (exchange_rate_milli IS NULL OR exchange_rate_milli > 0),
  ADD COLUMN IF NOT EXISTS base_amount_cents bigint CHECK (base_amount_cents IS NULL OR base_amount_cents > 0);

ALTER TABLE ez_life.movement_recurrences
  ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('PEN', 'USD')),
  ADD COLUMN IF NOT EXISTS exchange_rate_milli integer CHECK (exchange_rate_milli IS NULL OR exchange_rate_milli > 0),
  ADD COLUMN IF NOT EXISTS base_amount_cents bigint CHECK (base_amount_cents IS NULL OR base_amount_cents > 0);

ALTER TABLE ez_life.income_sources
  ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('PEN', 'USD'));

ALTER TABLE ez_life.savings_goals
  ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('PEN', 'USD'));

ALTER TABLE ez_life.debts
  ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('PEN', 'USD'));

ALTER TABLE ez_life.installment_loans
  ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('PEN', 'USD'));
