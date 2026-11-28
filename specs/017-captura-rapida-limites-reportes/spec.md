# Feature Specification: Captura Rápida Offline (Lenguaje Natural + Voz), Límites por Categoría y Reportes Avanzados

**Feature Branch**: `017-captura-rapida-limites-reportes`

**Created**: 2026-11-27

**Status**: Approved (Plan Maestro aprobado por el usuario)

**Input**: Bloque 3 del plan maestro: (1) entrada rápida en lenguaje natural 100% offline dentro de `QuickRecordSheet`/`MovementForm` con micro-insight post-registro, (2) dictado por voz opcional vía Web Speech API nativa, (3) límites mensuales opcionales por categoría de gasto integrados en el único pipeline de notificaciones (`Notification`) y en Regla 50/30/20, y (4) reportes avanzados por periodo con PDF ejecutivo y exportación Excel nativa `.xlsx` multi-hoja usando una librería 100% gratuita con carga diferida.

Constitución aplicable: v2.1.0.
- **Justificación de dependencia runtime (Principio I)**: se agrega `write-excel-file` (licencia MIT, 100% gratuita, sin telemetría ni servidor, cargada exclusivamente bajo demanda mediante `import()` dinámico al pulsar "Excel"). Escribir un paquete ZIP + OOXML `.xlsx` multi-hoja válido manualmente superaría ampliamente el umbral de 50 líneas del Principio VII.
- Lógica de negocio 100% pura en `core/use-cases/` (Principio III), tests unitarios y de UI (Principio IV), 100% offline-first (Principios V y XII), español latinoamericano con tuteo sin voseo (Principio VI), dinero en céntimos enteros solo PEN (Principio VIII), único pipeline de notificaciones (Principio XI).

## Problema

Registrar gastos cotidianos requiere hoy completar monto, cuenta, categoría y descripción campo por campo; las alertas de presupuesto solo existen a nivel de bloque 50/30/20 (no para una categoría específica como "Alimentación" o "Transporte"); y la exportación de datos solo genera una tabla plana sin resumen por periodo ni formato Excel nativo `.xlsx`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registro en lenguaje natural 100% offline + dictado por voz (Priority: P1)

Como usuario móvil apurado, quiero escribir o dictar una frase natural como `"25 almuerzo yape"` o `"gasté 14.50 taxi efectivo ayer"` dentro del registro rápido para que el formulario prellene monto, cuenta, categoría, fecha y concepto en segundos — siempre dejándome confirmar o ajustar antes de guardar, y mostrando un breve insight al guardar.

**Acceptance Scenarios**:

1. **Given** el formulario de nuevo movimiento abierto (online u offline), **When** el usuario escribe `"25 almuerzo yape"` y aplica o confirma la entrada rápida, **Then** el monto se llena con `25.00`, la cuenta selecciona `Yape` (si existe), la categoría selecciona la categoría de alimentación correspondiente y el concepto queda en `"Almuerzo"`.
2. **Given** un navegador que soporta Web Speech API (`SpeechRecognition`), **When** el usuario pulsa el botón de micrófono y dicta la frase, **Then** la transcripción alimenta la entrada rápida; si el navegador no soporta voz el botón no aparece, y si falla permiso o red muestra un aviso inline sin bloquear la escritura manual.
3. **Given** el usuario guarda un gasto usando "Guardar y registrar otro", **When** la categoría tiene límite mensual o pertenece a un bloque 50/30/20, **Then** el estado `role="status"` muestra un micro-insight breve (por ejemplo *"Guardado · llevas S/ 180.00 de S/ 400.00 en Comida"*).

---

### User Story 2 - Límites mensuales opcionales por categoría + alertas en pipeline único (Priority: P1)

Como usuario, quiero poder fijar un tope mensual opcional en soles para categorías específicas (además de la regla 50/30/20) para ver mi progreso y recibir alertas al superar el 80% y el 100% dentro del mismo sistema de notificaciones existente.

**Acceptance Scenarios**:

1. **Given** el usuario gestiona sus categorías de gasto (`OnboardingStep6` / Ajustes → Categorías), **When** ingresa un límite mensual opcional (ej. `400`), **Then** se guarda en céntimos enteros (`40000`) en `ExpenseCategory.monthly_limit` y se sincroniza localmente y vía `sync_record`.
2. **Given** una categoría con `monthly_limit` definido y gastos en el mes actual, **When** el usuario abre Finanzas → Regla 50/30/20, **Then** ve la barra de progreso y la frase *"Llevas S/ X de S/ Y"* junto a esa categoría.
3. **Given** una categoría supera el 80% o el 100% de su `monthly_limit`, **When** se ejecuta `evaluateNotifications`, **Then** genera exactamente una notificación por categoría y mes (`category_limit_80` / `category_limit_100`) deduplicada por `(type, category.id, YYYY-MM)`.

---

### User Story 3 - Reportes avanzados por periodo en PDF ejecutivo y Excel `.xlsx` (Priority: P2)

Como usuario, quiero exportar mis finanzas eligiendo el periodo (mes actual, mes anterior o todo el historial) en CSV, PDF ejecutivo con resumen 50/30/20 y top categorías, o Excel `.xlsx` multi-hoja, todo funcionando offline.

**Acceptance Scenarios**:

1. **Given** Ajustes → Datos y exportación, **When** el usuario elige "Mes actual", "Mes anterior" o "Todo el historial" y pulsa "Excel", **Then** se carga dinámicamente `write-excel-file` y se descarga un `.xlsx` con hojas *Resumen*, *Regla 50-30-20* y *Movimientos*.
2. **Given** el usuario pulsa "PDF", **When** se genera el documento bajo demanda, **Then** incluye resumen financiero del periodo (ingresos, egresos, balance neto, tasa de ahorro), desglose 50/30/20 y tabla de movimientos.

---

## Requirements *(mandatory)*

- **FR-001**: `parseNaturalMovement` MUST vivir en `src/core/use-cases/parseNaturalMovement.ts` como función pura, determinística, 100% offline y sin dependencias externas, devolviendo montos en céntimos enteros y soportando tipo (`EXPENSE`/`INCOME`/`TRANSFER`), monto, fecha relativa (`hoy`/`ayer`/`anteayer`), cuenta, categoría y concepto limpio.
- **FR-002**: `useVoiceInput` MUST encapsular `SpeechRecognition`/`webkitSpeechRecognition` (`lang: 'es-PE'`), degradar con gracia cuando no hay soporte/permiso/red (Principio XII) y nunca bloquear la entrada manual.
- **FR-003**: `buildPostSaveInsight` MUST ser una función pura en `src/core/use-cases/buildPostSaveInsight.ts` que devuelve una frase corta y neutral en tuteo reflejando el avance del límite de categoría (si existe) o del bloque 50/30/20.
- **FR-004**: `ExpenseCategory.monthly_limit?: number` MUST validarse en `LocalCategoryRepository` como entero positivo seguro (céntimos) o `undefined`, persistirse con migración Dexie `version(20)` y migración SQL aditiva en `supabase/migrations/`.
- **FR-005**: `evaluateNotifications` MUST agregar los tipos `category_limit_80` y `category_limit_100` en el único evaluador existente (Principio XI), alimentado por `useNotificationEvaluator`.
- **FR-006**: `buildMonthlyReportSummary` MUST calcular en `src/core/use-cases/` el filtro por periodo, totales, tasa de ahorro, desglose 50/30/20 y top categorías; `SettingsScreen` MUST cargar `write-excel-file` y `jsPDF` únicamente bajo demanda (`import()` dinámico) y ofrecer selector de periodo.
- **FR-007**: Todo el copy MUST cumplir tuteo latinoamericano neutro sin voseo (Principio VI) y sin tipografía monoespaciada ni `uppercase`.

## Success Criteria *(mandatory)*

- **SC-001**: Cobertura unitaria completa para `parseNaturalMovement`, `buildPostSaveInsight`, `evaluateNotifications` (`category_limit_80` / `category_limit_100`), `buildRuleView` (límites) y `buildMonthlyReportSummary`, más tests de UI para `MovementForm` (entrada natural) y `SettingsScreen` (selector de periodo y exportación Excel/PDF).
- **SC-002**: `write-excel-file` y `jsPDF` permanecen fuera del bundle inicial de `/` y `/app` y sus chunks quedan precacheados por `sw.js` para uso offline.
- **SC-003**: `vitest run`, `next lint`, `tsc --noEmit` y `next build && build-offline-cache.mjs` pasan con `0` errores.
