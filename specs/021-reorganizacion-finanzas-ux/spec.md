# Feature Specification: Reorganización de Finanzas, Deudas, Por Registrar, Wizard, Transferencias y Pulido UI/UX

**Feature Branch**: `021-reorganizacion-finanzas-ux`  
**Created**: 2026-12-03  
**Status**: Approved  
**Constitutional Alignment**: v3.0.0 (Principios I–XIII; cero nuevas dependencias runtime; dinero en enteros; offline-first en IndexedDB; copy en español latinoamericano neutro sin voseo)

## Contexto y Propósito

`ez-life` está evolucionando de ser únicamente una app de finanzas personales a convertirse en una plataforma integral para administrar y organizar la vida personal y en pareja (próximamente con secciones como calendario, lista de compras, entre otras). Para preparar esa arquitectura y corregir fricciones reales detectadas en el uso diario:

1. **Resumen → Deudas** debe mostrar también lo que ya se ha pagado en cada deuda/tarjeta/préstamo y permitir ingresar directamente a la deuda para operar (pagar cuota, abonar a capital, saldar o pagar tarjeta).
2. **Finanzas** debe centralizar toda su propia configuración (cuentas y saldos, fuentes de ingreso, ingresos y egresos mensuales recurrentes, porcentajes 50/30/20, categorías/subcategorías con límites y tipo de cambio) en una 4.ª pestaña `"Configuración"`, dejando **Ajustes** limpio para la configuración global de la app.
3. **Finanzas → Movimientos** requiere corregir la alineación y desbordamiento de la barra de filtros dentro del ancho del contenedor principal (`720px`).
4. **Completar configuración (Wizard)** desde Ajustes debe precargar los datos existentes en todos los pasos (1–6), permitir editar registros existentes además de agregar nuevos, permitir navegar libremente entre pasos y ofrecer un botón visible `"Salir"`.
5. **UI/UX de Cuentas e Ingresos** debe mejorar: el campo `"Saldo inicial"` en `PaymentAccountForm` debe mostrarse siempre visible (marcado como opcional) y `"Fuentes de ingreso"` debe usar tarjetas diferenciadas consistentes con el resto de la app, abriendo formulario en sheet y permitiendo configurar el día de pago opcional.
6. **Resumen → Por registrar** debe mantener una ventana cercana de 7 días para registros programados, mostrar siempre las fuentes de ingreso configuradas (incluso sin día fijo de pago) y permitir configurar ingresos/egresos mensuales recurrentes desde Finanzas → Configuración.
7. **Transferencias entre cuentas y retiro de efectivo**: hacer explícita y directa la funcionalidad para transferir dinero entre cuentas o retirar dinero en efectivo desde `"Nuevo registro → Transferir"` y accesos rápidos en Resumen/Finanzas.

## Requisitos Funcionales

### RF-01 — Resumen → Deudas: progreso pagado y navegación operativa
- En `Resumen → Deudas` (`AccountsAndDebts` + `useSummaryData`):
  - **Tarjetas de crédito**: mostrar cuánto se ha pagado en el mes actual (`Pagado este mes: ...`) además del monto usado / adeudado y día de pago.
  - **Préstamos en cuotas**: mostrar cuánto se lleva pagado (`Pagado S/ ... · X de Y cuotas`) además de la próxima cuota y el saldo restante.
  - **Deudas informales**: mostrar cuánto se ha pagado del total (`Pagado S/ ... de S/ ...`) junto al saldo por pagar.
- Cada tarjeta de crédito, préstamo en cuotas y deuda informal en `Resumen → Deudas` es interactiva: al hacer clic, navega a `Finanzas → Préstamos` enfocando y resaltando (`useRevealTarget`) esa tarjeta, préstamo o deuda para operar directamente sobre ella (pagar tarjeta, registrar cuota, abono a capital o devolución).
- El botón `"Agregar línea de crédito"` en tarjetas sin límite configurado permanece como acción independiente sin anidación de botones.

### RF-02 — Reorganización: `Finanzas → Configuración` vs `Ajustes` global
- `Finanzas` (`FinancesScreen`) pasa a tener 4 pestañas en `Segmented`:
  1. `Movimientos`
  2. `Regla 50/30/20`
  3. `Préstamos`
  4. `Configuración`
- `Finanzas → Configuración` (`FinancesConfigSection`) concentra:
  1. **Cuentas y saldos** (`PaymentAccountSettings` con acceso a `"Transferir"` y `"Nueva cuenta"`).
  2. **Fuentes de ingreso** (`IncomeSourceSettings`).
  3. **Ingresos y egresos mensuales** (`RecurringMovementSettings`: crear, editar, pausar/activar y eliminar reglas mensuales en `movement_recurrences`).
  4. **Regla 50/30/20 (porcentajes)** (`OnboardingStep5` en modo embebido).
  5. **Categorías y subcategorías de gasto** (`OnboardingStep6` en modo embebido, incluyendo límites mensuales).
  6. **Tipo de cambio de referencia (USD → PEN)**.
- `Regla 50/30/20` ofrece un acceso contextual directo a `Finanzas → Configuración`.
- `Ajustes` (`SettingsScreen`) conserva únicamente la configuración global de la app:
  - Acceso rápido (`Completar configuración`, `Ver tutorial`).
  - `Perfil` (cuenta y cierre de sesión / borrado local).
  - `Notificaciones` (hora del recordatorio diario, in-app, push).
  - `Apariencia` (tema visual, logros personales).
  - `Datos y exportación` (CSV, Excel, PDF).
- La paleta de comandos (`⌘K`) agrega la ruta `"Configurar finanzas"` (`finances:config`) y redirige los focos de cuentas (`account`) hacia `Finanzas → Configuración`.

### RF-03 — Alineación de filtros en `Finanzas → Movimientos`
- `MovementToolbar` organiza sus controles dentro de `720px` sin desbordar ni cortar opciones:
  - Fila 1: buscador a ancho completo.
  - Fila 2: `Segmented` de tipos (`Todos`, `Gastos`, `Ingresos`, `Transferencias`, `Compartido`) contenido en el ancho disponible.
  - Fila 3: selector de categoría (`flex-1`) + botón de orden por fecha (`shrink-0`) alineados en una misma fila con el borde del contenedor.

### RF-04 — Completar configuración (`OnboardingWizard` en modo ajustes)
- Al abrir `Completar configuración` desde `Ajustes` (o desde el checklist de `Resumen`):
  - Los pasos 1–6 precargan los datos existentes del usuario (ingreso principal y día de pago, efectivo y cuentas bancarias, tarjetas de crédito, préstamos en cuotas y deudas informales, porcentajes 50/30/20, categorías y subcategorías).
  - En `mode="settings"`, `LocalOnboardingRepository` actualiza los registros existentes (cuando `updateExisting: true`) en lugar de omitirlos, preservando la idempotencia estricta del onboarding inicial (`updateExisting: false`).
  - La barra superior del wizard muestra un botón visible `"Salir"` para volver a la app en cualquier momento sin perder los cambios guardados.
  - Los indicadores de progreso son clicables en `mode="settings"` y los pasos permiten avanzar y retroceder libremente (`Anterior` / `Siguiente`).

### RF-05 — UI/UX de Cuentas de pago y Fuentes de ingreso
- `PaymentAccountForm`: el campo `"Saldo inicial"` (opcional) se muestra siempre en el formulario principal, fuera de `"Más opciones"`. `"Más opciones"` solo aparece cuando el tipo es `"Crédito"` (o tiene campos avanzados aplicables).
- `IncomeSourceSettings`: muestra cada fuente de ingreso como una tarjeta diferenciada (`rounded-2xl bg-surface-2/60`) con nombre, monto mensual, badge con su día de pago (o `"Sin día fijo"`) y acciones claras (`Editar`, `Eliminar`). Crear o editar una fuente se realiza mediante un `Sheet` que incluye `Nombre`, `Ingreso mensual esperado` y `Día de pago (opcional)`.

### RF-06 — `Resumen → Por registrar` y movimientos mensuales configurados
- `buildPendingRegistrations` adopta una ventana de anticipación de 7 días (`REGISTRATION_LEAD_DAYS = 7`) para `income`, `recurrence`, `installment` y `card`.
- Las fuentes de ingreso (`IncomeSource`) sin `pay_day` configurado se muestran siempre como pendientes del mes actual hasta que se registren o se omitan en el mes (`day?: number`, `overdue: false`).
- `PendingRegistrations` y `evaluateNotifications` formatean correctamente ítems con `day` definido (`día N`) o sin día fijo (`mensual`).
- Los usuarios pueden crear, editar, pausar/activar y eliminar reglas de ingresos y egresos mensuales (`MovementRecurrence`) desde `Finanzas → Configuración → Ingresos y egresos mensuales`, las cuales alimentan automáticamente `Por registrar`.

### RF-07 — Transferencias entre cuentas y retiro de efectivo
- En `QuickRecordSheet`, la pestaña `'transfer'` pasa a llamarse `"Transferir"`.
- `TransferForm` incorpora selector rápido de operación:
  - `Entre cuentas` (origen y destino libres).
  - `Retirar efectivo` (fija destino en la cuenta `Efectivo` y sugiere descripción `"Retiro en efectivo"`).
  - `Pagar tarjeta` (cuando existe al menos una tarjeta de crédito activa; fija destino en la tarjeta y sugiere `"Pago de tarjeta"`).
- `TransferForm` respeta y muestra el símbolo de moneda de la cuenta origen (`PEN` / `USD`).
- Accesos directos en `Resumen → Cuentas` (`Transferir`), `Finanzas → Configuración → Cuentas` (`Transferir`) y `Finanzas → Préstamos` (`Pagar tarjeta` por cada tarjeta).

## Criterios de Éxito
1. `pnpm test` pasa al 100% incluyendo `src/voseoGuard.test.ts`.
2. `pnpm lint` termina con 0 errores.
3. `pnpm build` compila en TypeScript strict mode sin errores.
4. Todas las operaciones persisten en IndexedDB vía repositorios locales y funcionan completamente offline.
