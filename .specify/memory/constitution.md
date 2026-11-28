# Ez-life Constitution

## Core Principles

### I. Stack y Dependencias
TypeScript, React, Next.js, Supabase. Toda nueva dependencia runtime requiere justificación
explícita en la spec correspondiente — no se agrega una librería "porque sí" o "porque es la
moda".

### II. Spec Antes de Código
Toda funcionalidad DEBE tener una spec en `specs/` ANTES de escribir código. Código sin spec no
está autorizado por este proyecto, sin excepciones de "es un cambio chico".

### III. Lógica ≠ UI
Las reglas de negocio viven en funciones puras o hooks sin imports de UI (`core/use-cases`,
`core/domain`). Los componentes de `presentation/` solo renderizan y delegan — nunca deciden.

### IV. Tests
Todo caso de uso tiene al menos un test unitario (Vitest). El comportamiento de UI que implica
wiring o flujo de datos (conectar un formulario, cambiar qué se llama al hacer submit, agregar una
ruta) requiere test con Testing Library. Los cambios puramente de estilo visual o de tokens
(spacing, tipografía, colores, tamaños) no requieren test nuevo. Sin e2e hasta que una spec lo
requiera explícitamente.

### V. Persistencia Offline-First
IndexedDB es la fuente de verdad local. Supabase sincroniza a la nube mediante una capa de sync
custom. La app DEBE funcionar completamente sin conectividad, con una única excepción explícita:
el login inicial vía OAuth requiere conexión (ver `specs-legacy/001-ezlife-mvp/spec.md`
RF-01/RNF-01). La persistencia vive siempre detrás de una interfaz de repositorio.

### VI. Idioma
Código, tipos, variables y commits en inglés. El copy de UI va en español, centralizado a mano en
los componentes — v1 NO usa una librería de i18n: agregarla violaría los Principios I y VII (nueva
dependencia sin justificación suficiente frente al valor que aporta hoy). Esto se documenta como
deuda técnica explícita, no como una violación activa de esta constitución. README y documentos de
proyecto (specs, esta constitución) en español.

El copy de UI DEBE estar en español latinoamericano neutro, con tuteo (tú) y SIN voseo rioplatense
(nada de "querés", "podés", "tenés", "definí", "agregá", "eliminá", "asegurate", etc.). La regla
aplica a toda la app: textos de componentes, mensajes de error del dominio (`core/use-cases`,
repositorios) y las cadenas que verifican los tests. Un texto nuevo con voseo es una violación de
este principio.
Rationale: la app apunta a usuarios de Perú (PEN y USD) y de Latinoamérica en general; el voseo
rioplatense suena ajeno y se coló por inercia, no por decisión de producto.

### VII. Simplicidad
Si una librería aporta menos de 50 líneas de valor, se escribe a mano. Menos dependencias, menos
problemas.

### VIII. Dinero como Enteros
Todos los valores monetarios DEBEN almacenarse como enteros seguros (céntimos/centavos), nunca
floats. La app soporta `PEN` (`S/`, moneda base por defecto) y `USD` (`US$`). Todo tipo de cambio
DEBE almacenarse como entero positivo en milésimas (`exchange_rate_milli`, ej. `3750` representa
`3.750` PEN por 1 USD), nunca como float. Cada movimiento en moneda extranjera DEBE congelar su
equivalente convertido en moneda base (`base_amount_cents` y `exchange_rate_milli`) al momento de
guardarse, de modo que futuras actualizaciones del tipo de cambio nunca alteren balances ni
reportes históricos. La ausencia de campo `currency` en registros existentes DEBE interpretarse
siempre como `'PEN'` para compatibilidad total con datos previos.
Rationale: en Perú una proporción importante de ahorros, sueldos freelance, alquileres y tarjetas
opera en dólares (`USD`) junto a soles (`PEN`); mantener aritmética 100% entera y congelar el tipo
de cambio por movimiento preserva la exactitud contable y la reproducibilidad offline.

### IX. Membership Requiere Consentimiento Explícito, Nunca Implícito Por Autenticación
Todo espacio compartido o multi-usuario (ej. un espacio familiar/de pareja de finanzas) DEBE
modelar la membresía como una fila explícita creada a través de un flujo de invitación + aceptación.
Una sesión autenticada válida NUNCA implica membresía en un espacio compartido. No se permiten
políticas RLS de auto-inserción ni triggers sobre un evento de auth que otorguen membresía.
Rationale: este es el error de seguridad más caro posible en una app financiera compartida — un
usuario autenticado viendo o editando datos de un espacio del que no es miembro.

### X. Liquidaciones Informales Son Contables; Pagos de Préstamo Son Gasto Real
Saldar un `Debt` (deuda informal prestada/pedida entre personas, `applyDebtSettlement`) registra
únicamente que una obligación quedó resuelta (monto + fecha). NO DEBE generar un `Movement` de
ingreso/egreso — ese dinero no circula por la app en este momento, y crear un Movement corrompería
la distribución real de ingresos/egresos del usuario.

En cambio, registrar un `InstallmentPayment` sobre un `InstallmentLoan` (cuota de banco/caja,
cualquier `kind`: `installment` o `principal`) DEBE generar un `Movement` de egreso equivalente al
monto pagado, además de su registro de bookkeeping existente (fecha, tipo, cuotas restantes) — ese
pago es plata real que sale del bolsillo del usuario hacia el prestamista cada vez que ocurre, no
una liquidación simbólica.

Rationale: la simetría original entre `Debt` y `InstallmentLoan` fue una sobregeneralización — los
dos son "deudas" en el lenguaje cotidiano, pero solo saldar un `Debt` es contable-puro. Un pago de
cuota de préstamo es un gasto real y recurrente que el usuario necesita ver reflejado en su balance
y en el Historial de Movimientos como cualquier otro egreso — omitirlo le esconde plata que
realmente perdió, y rompe su distribución 50/30/20 tanto como omitir cualquier otro gasto real.

### XI. Un Solo Sistema de Recordatorios
Toda funcionalidad de recordatorio, alerta o impulso motivacional (hábitos, tareas, préstamos,
presupuesto, actividad de espacio compartido) DEBE extender el sistema de `Notification` existente
y su pipeline de evaluación. No se permiten mecanismos de notificación/recordatorio paralelos.
Rationale: evita que en el futuro aparezca un segundo sistema de reminders compitiendo con el que
ya existe (RF-16), duplicando preferencias de usuario y lógica de evaluación.

### XII. Offline-First No Es Negociable; Sync en Tiempo Real Es una Mejora Best-Effort
Cualquier comportamiento casi-instantáneo (ej. actualizaciones de un espacio familiar compartido)
es una mejora que se apoya sobre la capa de sync existente basada en pull. La app DEBE seguir
funcionando completamente offline y NO DEBE bloquearse ni degradarse cuando no hay conexión. Las
funcionalidades en tiempo real deben degradar con gracia a la cadencia de sync existente, sin
errores ni bloqueos de UI.
Rationale: agregar multi-usuario no puede convertir "offline-first" en "offline-a-veces" — es el
valor central de la app (Principio V) y no se negocia ni siquiera por una buena UX de espacio
compartido.

### XIII. Los Conceptos de Dominio Distintos Permanecen Distintos
`Habit` (recurrente, con racha), `Goal` (objetivo medible único — numérico o checklist), `Task`
(puntual, con fecha límite) y `SavingsGoal` (objetivo financiero) son entidades de dominio
separadas, con ciclos de vida y semántica de "completado" distintos. NO DEBEN colapsarse en una
sola entidad polimórfica, aun cuando parezca reducir duplicación.
Rationale: los cuatro conceptos tienen reglas de completado y de UI genuinamente distintas; una
entidad polimórfica compartida termina llena de campos opcionales y `if` según el tipo, que es peor
que la duplicación que evita.

## Governance

Esta constitución tiene precedencia sobre cualquier otra práctica, convención de equipo o atajo de
implementación documentado en otro lugar (incluyendo `CLAUDE.md`/`AGENTS.md`, que deben mantenerse
consistentes con este documento y nunca contradecirlo).

- **Enmiendas**: cualquier cambio a un Principio Central se hace exclusivamente a través de
  `/speckit-constitution`, nunca editando este archivo a mano ni "de paso" en un PR de feature.
  Cada enmienda actualiza la versión según semver (MAJOR: eliminación o redefinición incompatible
  de un principio; MINOR: principio o sección nueva; PATCH: aclaración de redacción) y dispara un
  Sync Impact Report.
- **Revisión de cumplimiento**: toda spec, diseño y PR debe verificar alineación con estos
  principios antes de mergear. Si una implementación necesita violar un principio, el precedente
  correcto es enmendar la constitución primero (con su justificación explícita), no violar en
  silencio.
- **Resolución de conflictos**: si esta constitución y una spec existente entran en conflicto, esta
  constitución gana; la spec se corrige.

**Version**: 3.0.0 | **Ratified**: 2026-09-14 | **Last Amended**: 2026-11-27
