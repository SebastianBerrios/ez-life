# Feature Specification: Mejoras en Nuevo Registro (Tabs Móviles, Acordeón de Subcategorías e Ingresos Puntuales)

**Feature Branch**: `023-quick-record-mobile-subcategories-income`  
**Created**: 2026-12-05  
**Status**: Approved  
**Constitutional Alignment**: v3.0.0 (Principios I–XIII; sin nuevas dependencias runtime; reglas de negocio en `core/use-cases`; enteros en céntimos; español latinoamericano neutro con tuteo y sin voseo; operación 100% offline-first)

## Contexto y Diagnóstico

El flujo de «Nuevo registro» (`QuickRecordSheet` + `MovementForm`) presenta tres fricciones concretas en uso cotidiano:

1. **Tipos de registro en mobile**: `<Segmented fullWidth>` utiliza `flex-1` (`flex-basis: 0%; flex-shrink: 1`) sobre las cinco pestañas (`Gasto`, `Ingreso`, `Transferir`, `Hábito`, `Meta`). En pantallas móviles de ~360–430px los botones se encogen por debajo de su contenido y los íconos y textos se superponen.
2. **Selección de subcategoría oculta**: Los chips de subcategoría se renderizan dentro de la sección colapsada «Más opciones» al final del formulario, desconectados visualmente de la categoría de gasto elegida.
3. **Ingresos puntuales bloqueados sin fuente**: La validación de dominio (`validateMovementSelection`), el repositorio local (`LocalMovementRepository.save`) y el selector obligatorio exigen una `income_source_id` para cualquier `INCOME` no-ajuste, impidiendo registrar ingresos ocasionales (como un regalo o un trabajo extra) sin crear previamente una fuente recurrente, pese a que IndexedDB y Supabase ya admiten `income_source_id` nulo.

## Requisitos Funcionales

- **FR-001 (Tipos de registro responsivos en mobile)**:
  - Blindar el modo `fullWidth` de `Segmented` usando `flex-[1_0_auto]` para evitar que las pestañas colapsen por debajo de su contenido.
  - Incorporar la prop `mobileStacked` en `Segmented` y activarla en `QuickRecordSheet`: en `< sm` se muestran las 5 opciones en columnas iguales (`grid grid-flow-col auto-cols-fr`) con ícono arriba y etiqueta `text-label-xs` truncable debajo (`min-h-12`, área táctil >= 44px), y en `>= sm` vuelve al diseño horizontal en píldora.
- **FR-002 (Acordeón integrado de subcategorías)**:
  - En `MovementForm`, mostrar los chips de subcategoría directamente dentro de la tarjeta de la categoría de gasto seleccionada (fuera de «Más opciones»), manteniendo replegadas las categorías inactivas y sin anidar `<button>` dentro de `<label>`.
  - Mantener la subcategoría como opcional (permite seleccionar y volver a tocar para deseleccionar) y excluir `expenseSubcategoryId` del contador de «Más opciones».
- **FR-003 (Ingresos puntuales sin fuente de ingreso)**:
  - Permitir registrar movimientos `type = 'INCOME'` sin `income_source_id` en dominio (`validateMovementSelection`), repositorio (`LocalMovementRepository.save`) y UI (`MovementForm`).
  - Ofrecer **«Sin fuente (ingreso puntual)»** como primera opción explícita del selector y como valor por defecto cuando no hay prefill ni edición de un ingreso con fuente, funcionando incluso con cero fuentes configuradas.
  - Conservar la validación de existencia y propiedad en `LocalMovementRepository` cuando sí se envía un `income_source_id`.
  - Mantener la descripción opcional con placeholder sugerido (`Ej. Regalo, trabajo extra...`) y mostrar la etiqueta **«Ingreso puntual»** en el historial (`describeMovement` y `MovementRows`) cuando un ingreso no tiene fuente.

## Criterios de Éxito

- **SC-001**: `pnpm test` pasa al 100%, incluyendo `src/voseoGuard.test.ts`, `src/typographyGuard.test.ts`, `src/tokens.contrast.test.ts`, `segmented.test.tsx`, `quickRecordRules.test.ts`, `describeMovement.test.ts`, `LocalMovementRepository.test.ts` y `MovementForm.test.tsx`.
- **SC-002**: `pnpm lint` termina con cero errores.
- **SC-003**: `pnpm build` compila limpio y genera el bundle + Service Worker (`public/sw.js`) con operación completa offline.
