# Feature Specification: Soporte Multidivisa PEN (S/) y USD (US$) con Aritmética Entera

**Feature Branch**: `019-multidivisa-pen-usd`  
**Created**: 2026-11-27  
**Status**: Approved (Plan Maestro Fase 5)  
**Constitutional Alignment**: v3.0.0 (enmienda previa de Principio VIII aprobada antes de escribir código; Principios I–XIII)

## Contexto y Motivación

En Perú es habitual combinar cuentas en soles (`PEN`, `S/`) con ahorros, remuneraciones, suscripciones o tarjetas de crédito en dólares (`USD`, `US$`). Hasta la versión 2.1.0 de la constitución, `ez-life` operaba exclusivamente en `PEN`. Tras la enmienda constitucional a **v3.0.0**, esta spec habilita cuentas y movimientos en `PEN` y `USD` manteniendo:

1. **Cero floats**: todo valor monetario se almacena como entero seguro (céntimos/centavos) y todo tipo de cambio se almacena como entero positivo en milésimas (`exchange_rate_milli`, ej. `3750` = `3.750` PEN/USD).
2. **Inmutabilidad histórica**: cada movimiento en `USD` congela `currency`, `exchange_rate_milli` y `base_amount_cents` (su equivalente en `PEN`) al guardarse, evitando que cambiar el tipo de cambio en el futuro reescriba meses pasados.
3. **Cero ruido para usuarios solo-PEN**: cualquier registro sin `currency` se interpreta como `'PEN'`, manteniendo idéntica la experiencia actual para quienes solo usan soles.
4. **Cero nuevas dependencias runtime** (Principios I y VII).

## Requisitos Funcionales

### US1 — Conversión y formato determinístico 100% entero
- **FR-001**: Definir `export type CurrencyCode = 'PEN' | 'USD'` en `src/core/domain/models/types.ts` y campos opcionales aditivos en `Profile` (`default_currency`, `usd_pen_rate_milli`), `PaymentAccount` (`currency`), `Movement` (`currency`, `exchange_rate_milli`, `base_amount_cents`), `IncomeSource` (`currency`), `SavingsGoal` (`currency`), `Debt` (`currency`), `InstallmentLoan` (`currency`) y `CardDebtSummary` (`currency`).
- **FR-002**: Crear módulo puro `src/core/use-cases/convertMoneyCents.ts` con:
  - `DEFAULT_USD_PEN_RATE_MILLI = 3750` (`3.750` PEN/USD)
  - `normalizeCurrency(currency?)`, `currencySymbol(currency?)` (`S/` o `US$`)
  - `convertUsdCentsToPenCents(usdCents, rateMilli)` usando aritmética entera con redondeo exacto half-up (`Math.sign(n) * Math.floor((Math.abs(n) * rateMilli + 500) / 1000)`)
  - `convertToBasePenCents(amountCents, currency, rateMilli)`
  - `effectiveBaseAmountCents(movement, fallbackRateMilli?)` (prioriza siempre el snapshot congelado `base_amount_cents`)
  - `parseExchangeRateMilli(raw)` y `formatExchangeRateMilli(rateMilli)` sin floats.
- **FR-003**: Extender `formatMoneyParts`, `formatMoney`, `maskMoneyText` (enmascarando tanto `S/` como `US$`), `Money` (`currency` opcional) y `AmountHero` (`currency` opcional).

### US2 — Cuentas en Soles o Dólares y tipo de cambio offline
- **FR-004**: `PaymentAccountForm.tsx` DEBE permitir elegir la moneda de la cuenta (`PEN · Soles (S/)` por defecto o `USD · Dólares (US$)`) y mostrar el símbolo correspondiente en saldo inicial y línea de crédito.
- **FR-005**: `PaymentAccountSettings.tsx` y `AccountsAndDebts.tsx` DEBEN mostrar el saldo de cada cuenta en su moneda nativa (`S/` o `US$`), sin ruido adicional para cuentas en soles.
- **FR-006**: `SettingsScreen.tsx` (sección *"Cuentas e ingresos"*) DEBE ofrecer un ajuste offline para el **Tipo de cambio de referencia (USD → PEN)** persistido en `Profile.usd_pen_rate_milli` (por defecto `3.750`).

### US3 — Movimientos en USD con snapshot congelado y consolidación en PEN
- **FR-007**: Al seleccionar una cuenta en `USD` dentro de `MovementForm.tsx`, el input de monto y los chips rápidos muestran `US$`, se muestra una vista previa en vivo del equivalente en soles (`≈ S/ ...`) con posibilidad de ajustar el tipo de cambio puntual de esa operación, y al guardar se persisten `currency: 'USD'`, `exchange_rate_milli` y `base_amount_cents`.
- **FR-008**: `MovementRows.tsx` muestra el monto del movimiento en su moneda nativa (`US$`) junto al equivalente congelado `≈ S/ ...` cuando corresponde (respetando el modo discreto `hidden`).
- **FR-009**: `calculateMonthBalance.ts`, `calculateCategoryBreakdown.ts`, `compareMonthlyPeriods.ts`, `calculateAvailableCapital.ts`, `buildMonthlyReportSummary.ts` y `exportMovements.ts` DEBEN consolidar los totales de balance, regla 50/30/20 y reportes en moneda base `PEN` utilizando `effectiveBaseAmountCents`, preservando el invariante `balance === opening + entro - salio - ahorraste + sacaste + ajuste` y conservando las cuentas individuales en su moneda nativa.

### Persistencia y Migración Aditiva
- **FR-010**: Incrementar Dexie en `src/infrastructure/db/db.ts` a `version(21)` (campos opcionales no indexados).
- **FR-011**: Crear migración SQL aditiva local en `supabase/migrations/20261127121000_multicurrency_pen_usd.sql` con restricciones `CHECK` para `'PEN' | 'USD'` y `exchange_rate_milli > 0`. Validar los campos en `validatePaymentAccount.ts`, `LocalMovementRepository.ts` y `LocalProfileRepository.ts`.

## Criterios de Éxito y Verificación

- **SC-001**: Tests unitarios en `src/core/use-cases/convertMoneyCents.test.ts` y `src/core/use-cases/formatMoney.test.ts` verificando aritmética entera, redondeo half-up, parseo/formato de tipo de cambio, snapshot inmutable y enmascarado de `US$`.
- **SC-002**: Tests de UI (`MovementForm.multicurrency.test.tsx`) verificando creación de cuenta `USD`, registro de gasto `USD` con snapshot congelado `base_amount_cents` y verificación de que actualizar el tipo de cambio en el perfil no altera el movimiento histórico.
- **SC-003**: 100% de suites existentes en verde (sin regresiones para usuarios solo-PEN), `tsc --noEmit` 0 errores, `next lint` 0 errores, guardias (`voseoGuard`, `typographyGuard`, `tokens.contrast`, `nextConfig.headers`) en verde y operación offline verificada.
