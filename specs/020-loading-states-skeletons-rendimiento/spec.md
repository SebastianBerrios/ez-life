# Feature Specification: Estados de Carga, Skeletons sin Salto de Layout (CLS) y Mejora de Rendimiento Percibido

**Feature Branch**: `020-loading-states-skeletons-rendimiento`  
**Created**: 2026-12-03  
**Status**: Approved  
**Constitutional Alignment**: v3.0.0 (Principios I–XIII; cero nuevas dependencias runtime; refuerza Principios V y XII offline-first)

## Contexto y Diagnóstico

El análisis de la aplicación actual identifica tres causas raíz que explican la sensación de lentitud, los saltos visuales durante la carga y la falta de retroalimentación inmediata en las acciones del usuario:

1. **Lentitud real y percibida**:
   - `src/infrastructure/auth/observeAccountSession.ts` bloquea la entrada a la aplicación en la pantalla `"Cargando..."` esperando `supabase.rpc('enroll_self')` y un `syncNow()` completo aun cuando el usuario ya completó el onboarding localmente (`progress === 6`) y tiene sus datos disponibles en IndexedDB.
   - `src/infrastructure/sync/CustomSyncLayer.ts` descarga las 23 tablas de Supabase en un bucle estrictamente secuencial (`for ... await`), multiplicando la latencia de red por ~23 round-trips en cada ciclo de sincronización.
   - `src/presentation/hooks/useLocalQuery.ts` restablece `loading = true` en cada cambio de mes en Finanzas (y al cambiar parámetros de consulta), provocando un flash completo de skeleton en lugar de conservar los datos anteriores mientras refresca.
   - `src/presentation/components/MainFlow.tsx` usa `next/dynamic` sin prefetch previo al navegar y con un `ScreenFallback` genérico de 2 cajas; además, `src/presentation/hooks/usePersonalProgress.ts` consulta IndexedDB incluso cuando `userId === ''`.

2. **Skeletons ausentes o desalineados con la geometría real (saltos de layout / CLS)**:
   - Imágenes sin dimensiones reservadas ni placeholder: `AccountAvatar` (`src/presentation/components/BottomNav.tsx`) y la vista previa de boleta/comprobante (`src/presentation/components/MovementForm.tsx`).
   - Figuras, métricas hero y gráficos (`recharts`) que flashean texto plano, muestran un estado vacío prematuro o renderizan bloques con alturas muy distintas a las reales: `RuleSection.tsx` y `LoansSection.tsx` (no reciben `loading` desde `FinancesScreen.tsx`), `HabitDashboard.tsx`, `TaskDashboard.tsx`, `GoalDashboard.tsx`, `AnalyticsSection.tsx`, `Dashboard.tsx`, `ControlPage.tsx` y `PersonalProgress.tsx`.
   - Listas/tablas y paneles de datos: `MovementList.tsx`, `SharedSpaceScreen.tsx`, `SharedSpaceBalances.tsx`, `DebtList.tsx`, `InstallmentLoanList.tsx`, `IncomeSourceSettings.tsx` (actualmente sin estado de carga inicial), `PaymentAccountSettings.tsx`, `NotificationHistory.tsx`, `CommandPalette.tsx`, `SettingsScreen.tsx`, `OnboardingStep5.tsx` y `OnboardingStep6.tsx`.

3. **Interacciones de usuario sin estado de carga ni prevención de doble clic**:
   - `LoginScreen.tsx` (botones Google/GitHub sin indicador de carga al iniciar OAuth).
   - `ConfirmDialog.tsx` (sin spinner en el botón de confirmación cuando `busy` o `submitting` están activos).
   - `PendingRegistrations.tsx` (`Omitir este mes`), `SetupChecklistCard.tsx` (`Descartar`), `MainFlow.tsx` (`openCompleteSetup` y `Cerrar sesión` en `sync-error`), `BottomNav.tsx` (`Cerrar sesión`).
   - `ControlPage.tsx` / `useControlData.ts` / `TodayFocusCard.tsx` / `HabitsPanel.tsx` / `TasksPanel.tsx` / `GoalsPanel.tsx` (`CheckButton`, tarea rápida, detener recurrencia, `+ 1`, hitos).
   - `DebtList.tsx` (`Registrar devolución`, `Marcar como saldado`) e `InstallmentLoanList.tsx` (`Pagar cuota(s)`, spinner en `Confirmar abono`, estado de carga en `Ver historial de pagos`).
   - `SharedSpaceSettings.tsx` (spinner en cambio de modo de permisos), `NotificationHistory.tsx` (`Marcar leída`), `SettingsScreen.tsx` (guardar tipo de cambio, switches de notificación/push, hora de recordatorio, exportación con spinner solo en el botón pulsado y cierre de sesión).
   - `IncomeSourceSettings.tsx` (spinner al guardar fuente de ingreso), `PaymentAccountSettings.tsx` (`Sí, archivar`) y `OnboardingStep1`–`6` (spinners consistentes y acciones de categorías/subcategorías/límites en el paso 6).

## Requisitos Funcionales

### US1 — Arranque instantáneo offline-first, sync en oleadas paralelas y navegación fluida

- **FR-001**: `src/infrastructure/auth/observeAccountSession.ts` DEBE consultar primero `LocalOnboardingRepository.progress(account.id)`. Si `progress === 6` (onboarding ya completado en este dispositivo), DEBE emitir de inmediato el estado `completed: true` y ejecutar `enroll_self` + `syncNow()` en segundo plano sin bloquear la entrada a la app. Si `progress < 6` y el navegador está en línea, DEBE mantener el bloqueo actual antes de resolver la ruta para evitar reiniciar el onboarding por error y poder reportar `syncError` ante fallos.
- **FR-002**: `src/infrastructure/sync/CustomSyncLayer.ts` DEBE ejecutar el pull en oleadas paralelas (`Promise.all`) respetando estrictamente las dependencias padre → hijo:
  - `payment_accounts` antes de `movement_recurrences` y `movements`;
  - `expense_categories` antes de `expense_subcategories`;
  - `shared_spaces` antes de `memberships` / `shared_invites` y `shared_movements`;
  - `habits` antes de `habit_completions`;
  - `installment_loans` antes de `installment_payments`.
  Debe preservar la guarda `sameSession()`, el orden de push, la política de tombstones locales y la regla de no ejecutar push si falla algún pull.
- **FR-003**: Exponer un estado reactivo sutil y no bloqueante de sincronización en segundo plano desde `useSyncManager.ts` hacia `MainFlow.tsx` / `Layout.tsx` / `BottomNav.tsx` para informar al usuario cuando hay una sincronización en curso sin impedirle operar offline-first.
- **FR-004**: `src/presentation/hooks/useLocalQuery.ts` DEBE separar `loading` (primera carga cuando aún no hay datos previos) de `fetching` (recargas por cambio de mes o parámetros), manteniendo el contenido previo visible mientras actualiza para evitar parpadeos de skeleton al navegar entre meses en Finanzas o Resumen.
- **FR-005**: `MainFlow.tsx` / `BottomNav.tsx` DEBEN hacer prefetch de los módulos dinámicos (`next/dynamic`) al hover o focus en los botones de navegación, usar fallbacks geométricos específicos por ruta en lugar de un `ScreenFallback` genérico de 2 cajas, y agregar una guardia `if (!userId)` en `src/presentation/hooks/usePersonalProgress.ts` para evitar consultas innecesarias a IndexedDB antes de contar con un perfil activo.

### US2 — Skeletons geométricos en imágenes, listas/tablas y figuras/gráficos (sin CLS)

- **FR-006 (Imágenes)**:
  - `AccountAvatar` en `src/presentation/components/BottomNav.tsx` DEBE reservar dimensiones fijas, mostrar un `Skeleton` circular durante la carga de la imagen, aplicar fade-in en `onLoad` y caer al ícono `User` ante `onError` o estado offline.
  - La vista previa del comprobante en `src/presentation/components/MovementForm.tsx` DEBE declarar `width`/`height` explícitos y mostrar un `Skeleton` mientras carga o se procesa el escaneo.
- **FR-007 (Figuras, métricas hero y gráficos)**:
  - `FinancesScreen.tsx` DEBE pasar `loading` a `RuleSection.tsx` y `LoansSection.tsx` para evitar mostrar estados vacíos o ceros prematuros mientras carga por primera vez.
  - `HabitDashboard.tsx`, `TaskDashboard.tsx`, `GoalDashboard.tsx`, `AnalyticsSection.tsx`, `RuleSection.tsx`, `LoansSection.tsx`, `Dashboard.tsx`, `ControlPage.tsx` y `PersonalProgress.tsx` DEBEN renderizar skeletons geométricos que repliquen las alturas, grillas y proporciones reales de sus tarjetas hero, barras y gráficos (`recharts`).
- **FR-008 (Listas/tablas y formularios asíncronos)**:
  - `MovementList.tsx`, `SharedSpaceScreen.tsx`, `SharedSpaceBalances.tsx`, `DebtList.tsx`, `InstallmentLoanList.tsx`, `IncomeSourceSettings.tsx` (agregando estado `loading` inicial), `PaymentAccountSettings.tsx`, `NotificationHistory.tsx`, `CommandPalette.tsx`, `SettingsScreen.tsx`, `OnboardingStep5.tsx` y `OnboardingStep6.tsx` DEBEN mostrar skeletons estructurados acordes a sus filas/bloques en lugar de texto `"Cargando..."` plano o estados vacíos prematuros.

### US3 — Loading states en todas las interacciones de usuario

- **FR-009 (Primitivos compartidos)**:
  - Agregar la prop opcional `loading?: boolean` en `Button` (`src/components/ui/button.tsx`) que active `disabled`, `aria-busy="true"` y muestre `<Loader2 className="animate-spin" aria-hidden="true" />`.
  - Actualizar `ConfirmDialog.tsx` (`src/components/ui/confirm-dialog.tsx`) para mostrar spinner y estado ocupado en el botón de confirmación mientras `busy` o `submitting` es verdadero.
- **FR-010 (Autenticación y sesión)**:
  - `LoginScreen.tsx`: estado de carga independiente por proveedor (`google` / `github`), bloqueando ambos botones durante el flujo OAuth e indicando el progreso en el botón pulsado.
  - `BottomNav.tsx`, `SettingsScreen.tsx` y `MainFlow.tsx` (incluyendo la pantalla `sync-error`): mostrar estado de carga y prevenir doble clic al cerrar sesión o reintentar sincronización.
- **FR-011 (Resumen y Control)**:
  - Resumen: estado de carga en `Omitir este mes` (`PendingRegistrations.tsx`), `Descartar` (`SetupChecklistCard.tsx`) y al abrir pasos pendientes (`openCompleteSetup` en `MainFlow.tsx`).
  - Control: `useControlData.ts` DEBE exponer `busyKeys` / `isBusy(key)` para reflejar estado ocupado por ítem y evitar doble envío en `CheckButton` (`controlUi.tsx`), `TodayFocusCard.tsx`, `HabitsPanel.tsx`, `TasksPanel.tsx` (incluyendo tarea rápida y detener recurrencia) y `GoalsPanel.tsx` (`+ 1` e hitos).
- **FR-012 (Finanzas, Espacios compartidos, Notificaciones, Ajustes y Onboarding)**:
  - `DebtList.tsx`: estado de carga en `Registrar devolución` y `Marcar como saldado`.
  - `InstallmentLoanList.tsx`: estado de carga en `Pagar cuota(s)`, spinner en `Confirmar abono` y estado de carga al expandir `Ver historial de pagos`.
  - `SharedSpaceSettings.tsx`: spinner en el botón de cambio de modo de permisos.
  - `NotificationHistory.tsx`: estado ocupado por notificación al pulsar `Marcar leída`.
  - `SettingsScreen.tsx`: estados de carga al guardar tipo de cambio, al cambiar toggles/select de notificaciones (`inapp`, `push`, hora de recordatorio) y spinner únicamente en el botón de exportación pulsado (`CSV`, `Excel` o `PDF`).
  - `IncomeSourceSettings.tsx`: spinner al guardar fuente de ingreso.
  - `PaymentAccountSettings.tsx`: estado ocupado al confirmar `Sí, archivar`.
  - `OnboardingStep1`–`6`: spinners consistentes en todos los envíos y estados de carga en las acciones de agregar/eliminar categorías, subcategorías y límites mensuales en `OnboardingStep6.tsx`.

## Criterios de Éxito y Verificación

- **SC-001 (Unitarios)**: Tests en `observeAccountSession.test.ts` y `CustomSyncLayer.test.ts` verificando entrada inmediata con `progress === 6`, bloqueo con `progress < 6`, pull en oleadas paralelas respetando dependencias padre → hijo, guarda `sameSession()` y aborto de push ante error de pull.
- **SC-002 (UI / Testing Library)**: Tests verificando `Button` (`loading`), `ConfirmDialog` (spinner y bloqueo), `LoginScreen` (estado por proveedor), `AccountAvatar` (skeleton, carga y fallback), `FinancesScreen` (`RuleSection` y `LoansSection` en carga), `ControlPage` (`isBusy` por ítem) e `IncomeSourceSettings` (skeleton inicial y spinner al guardar).
- **SC-003 (Calidad y Guardias)**: `pnpm test` 100% en verde, `pnpm lint` con 0 errores, y todas las guardias constitucionales (`voseoGuard`, `typographyGuard`, `tokens.contrast`, `nextConfig.headers`) pasando sin excepciones.
- **SC-004 (Offline-First)**: Verificación de que la app abre de inmediato y todas las acciones y skeletons/loading states funcionan correctamente sin conexión a internet.
