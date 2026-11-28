# Feature Specification: Fundamentos Técnicos, Rendimiento, Seguridad HTTP, PWA y UX Nativa

**Feature Branch**: `015-fundamentos-tecnicos-pwa`

**Created**: 2026-11-27

**Status**: Approved (Plan Maestro aprobado por el usuario)

**Input**: Bloque 1 del plan maestro de lanzamiento público derivado del benchmark comparativo con `confi.pe`: optimización de carga inicial, encabezados HTTP de seguridad, manifest PWA instalable con marca vectorial unificada, reemplazo de diálogos nativos del navegador (`alert`/`confirm`), borrado opcional de datos locales al cerrar sesión y extensión del modo discreto (ocultar montos).

Constitución aplicable: v2.1.0. **Cero nuevas dependencias runtime** (Principios I y VII — de hecho, se retira `framer-motion` al reemplazarse por animaciones CSS nativas de `tw-animate-css`). Sin cambios de esquema de base de datos ni de sincronización (Principios V y XII). Dinero siempre en céntimos enteros, solo PEN (Principio VIII). Copy en español latinoamericano neutro con tuteo y sin voseo (Principio VI).

## Problema

Tras completar el rediseño visual minimalista (specs `013` y `014`), la auditoría técnica de **ez-life** frente a aplicaciones financieras en producción en Perú reveló cinco brechas estructurales antes de un lanzamiento público:

1. **Bundle inicial sobredimensionado (~583 kB First Load JS)**: `MainFlow` importa de forma estática todas las pantallas secundarias, `SettingsScreen` importa `jsPDF` y `jspdf-autotable` de forma estática aunque solo se usan al exportar PDF, `AnalyticsSection` arrastra `recharts` al bundle inicial pese a iniciar plegada, `framer-motion` se carga para una única transición de entrada de 250 ms en `Dashboard`, y persiste la fuente huérfana `GeistVF.woff`.
2. **Ausencia de encabezados HTTP de seguridad**: `next.config.mjs` está vacío (`{}`), sin `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, ni `poweredByHeader: false`.
3. **PWA incompleta e identidad visual desactualizada en metadatos**: no existe `manifest.webmanifest` ni `apple-icon`, `icon.tsx` y `opengraph-image.tsx` conservan el emoji `🌿` y colores anteriores a la spec `013`, y `opengraph-image.tsx` contiene el error tipográfico `"Tu finanzas, sin complicaciones."`.
4. **Diálogos bloqueantes del navegador**: 7 componentes aún usan `window.confirm` o `window.alert`, rompiendo la sensación de app nativa PWA, la accesibilidad por teclado y el lenguaje visual cálido.
5. **Privacidad en dispositivo compartido y modo discreto parcial**: cerrar sesión conserva los datos locales sin ofrecer opción explícita de limpiar el dispositivo, y el botón "Ocultar montos" solo aplica al Resumen y no a Finanzas ni Espacio Compartido.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Carga inicial ligera y diferida sin perder operación offline (Priority: P1)

Como usuario móvil con conexión lenta o limitada, quiero que la app cargue mucho más rápido al abrirse, descargando gráficos de analítica y el generador de PDF solo cuando los uso, y que todo siga funcionando sin internet una vez abierta la app.

**Independent Test**: Compilar producción (`pnpm build`) y comparar el tamaño de First Load JS de `/` frente a la línea base (583 kB); abrir Analítica en Control y exportar PDF en Ajustes tanto online como offline tras recarga.

**Acceptance Scenarios**:

1. **Given** la compilación de producción (`pnpm build`), **When** se inspecciona el tamaño del bundle inicial de `/`, **Then** `jsPDF`, `jspdf-autotable`, `recharts` y las pantallas secundarias viven en chunks separados y el First Load JS se reduce significativamente respecto a la línea base.
2. **Given** `framer-motion` retirado de `package.json`, **When** se navega por la app en modo normal y con `prefers-reduced-motion: reduce`, **Then** las transiciones usan CSS nativo (`tw-animate-css`) y respetan la preferencia de movimiento reducido.
3. **Given** el usuario en Ajustes → Datos y exportación, **When** pulsa "PDF" (online u offline tras precacheo del Service Worker), **Then** el reporte PDF se genera exactamente igual que antes.
4. **Given** el usuario en Control y hábitos, **When** abre la pantalla, **Then** los dashboards de `recharts` no se cargan hasta desplegar "Analítica", y al desplegarla se renderizan completos.

---

### User Story 2 - Encabezados HTTP de seguridad estrictos (Priority: P1)

Como usuario que confía sus finanzas personales a ez-life, quiero que las respuestas HTTP incluyan protecciones estándar contra clickjacking, XSS, MIME sniffing y fuga de referrers.

**Independent Test**: Verificar `next.config.mjs` mediante test unitario y comprobar los encabezados reales en un servidor de producción local (`next start`) con cero errores en la consola del navegador.

**Acceptance Scenarios**:

1. **Given** cualquier ruta servida por Next.js, **When** se inspeccionan sus encabezados de respuesta HTTP, **Then** incluye `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy`, y omite `X-Powered-By`.
2. **Given** la app corriendo en producción con la CSP activa, **When** el usuario navega, inicia sesión por OAuth, carga avatares de Google/GitHub, sincroniza con Supabase y registra el Service Worker, **Then** no se produce ningún bloqueo CSP ni error de consola.

---

### User Story 3 - PWA instalable real y marca vectorial coherente (Priority: P1)

Como usuario móvil, quiero poder instalar ez-life como una aplicación en mi pantalla de inicio con su nombre, ícono vectorial cálido, color de fondo coherente y accesos directos, y compartir el enlace sin errores tipográficos.

**Independent Test**: Inspeccionar `/manifest.webmanifest`, `/icon`, `/apple-icon`, `/opengraph-image` y los íconos PWA estáticos en `public/icons/` (verificando que también están incluidos en el precacheo offline de `sw.js`).

**Acceptance Scenarios**:

1. **Given** un navegador compatible con PWA, **When** solicita `/manifest.webmanifest`, **Then** recibe un manifiesto válido con `display: "standalone"`, `start_url: "/"`, colores cálidos (`#FBF5EA`), íconos `192×192`, `512×512` y `maskable`, y al menos 2 `shortcuts`.
2. **Given** el favicon, el ícono de Apple (`180×180`) y la imagen Open Graph (`1200×630`), **When** se renderizan, **Then** usan una marca vectorial geométrica coherente con la paleta cálida crema/ciruela/verde pastel (sin emoji `🌿`), y la imagen OG muestra `"Tus finanzas, sin complicaciones."` sin erratas.

---

### User Story 4 - Diálogos accesibles nativos en lugar de `alert` y `confirm` (Priority: P1)

Como usuario, quiero que todas las confirmaciones de borrado o salida y los avisos de error usen diálogos y mensajes integrados en el lenguaje visual de ez-life, nunca ventanas nativas del navegador (`window.confirm` / `window.alert`).

**Independent Test**: Buscar `alert(` y `confirm(` en todo `src/` (excluyendo tests): 0 coincidencias. Probar borrado de movimiento, deuda, préstamo en cuotas, fuente de ingreso, hábito/tarea/meta y abandono de espacio compartido cancelando primero y confirmando después.

**Acceptance Scenarios**:

1. **Given** cualquier acción destructiva (eliminar movimiento, deuda, préstamo en cuotas, fuente de ingreso, hábito, tarea, meta o abandonar un espacio compartido), **When** el usuario la activa, **Then** se abre un diálogo accesible con título, descripción clara, botón "Cancelar" y botón destructivo de confirmación.
2. **Given** el diálogo de confirmación abierto, **When** el usuario pulsa "Cancelar" o `Escape`, **Then** no se elimina ni modifica ningún dato.
3. **Given** un error al exportar CSV/PDF, al solicitar notificaciones push o al borrar un registro, **When** ocurre, **Then** se muestra un mensaje `role="alert"` inline dentro de la vista, nunca `window.alert`.

---

### User Story 5 - Borrado opcional de datos locales y modo discreto global (Priority: P2)

Como usuario que puede abrir la app en una computadora compartida o en transporte público, quiero poder cerrar sesión borrando los datos locales de este dispositivo si lo elijo, y quiero que activar "Ocultar montos" enmascare también mis cifras en Finanzas y Espacio Compartido.

**Independent Test**: En Ajustes → Perfil, probar "Cerrar sesión y borrar datos locales" (con confirmación explícita) y verificar que IndexedDB y la selección local quedan vacías. Activar "Ocultar montos" y navegar a Resumen, Finanzas (las 3 pestañas) y Espacio Compartido verificando que las cifras se enmascaran consistentemente.

**Acceptance Scenarios**:

1. **Given** Ajustes → Perfil, **When** el usuario elige "Cerrar sesión", **Then** conserva los datos locales como hasta ahora; **When** elige "Cerrar sesión y borrar datos locales" y confirma en el diálogo, **Then** se limpia la base local IndexedDB y `localStorage` de la sesión antes de volver al login.
2. **Given** el interruptor "Ocultar montos" activado en Resumen o en el encabezado de Finanzas, **When** el usuario cambia entre Resumen, Finanzas (Movimientos, Regla 50/30/20, Préstamos) y Espacio Compartido, **Then** todos los montos sensibles aparecen enmascarados (`••••`) y la preferencia se mantiene sincronizada entre vistas y tras recargar.

---

### Edge Cases

- **Exportación PDF offline con carga diferida**: `scripts/build-offline-cache.mjs` incluye todos los archivos estáticos de `.next/static` (incluidos chunks dinámicos de `jsPDF` y `recharts`), por lo que el `import()` dinámico se resuelve desde el caché del Service Worker incluso sin conexión.
- **Múltiples tabs o cambios en `useHideAmounts`**: cambiar el modo discreto en Resumen actualiza inmediatamente Finanzas y Espacio Compartido mediante un evento compartido en memoria (sin recargar la página).
- **Cancelación rápida o doble clic en `ConfirmDialog`**: el botón de confirmación se deshabilita mientras la acción asíncrona está en curso para evitar doble ejecución.
- **Reapertura de IndexedDB tras borrado local**: tras borrar los datos locales del dispositivo, el siguiente inicio de sesión reabre Dexie limpiamente sin errores de conexión cerrada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `MainFlow` MUST cargar mediante importación diferida (`next/dynamic`) las pantallas secundarias (`FinancesScreen`, `ControlPage`, `SharedSpaceScreen`, `PersonalProgress`, `SettingsScreen`, `OnboardingWizard`, `CommandPalette`), mostrando skeletons coherentes mientras cargan.
- **FR-002**: `AnalyticsSection` MUST importar dinámicamente `HabitDashboard`, `TaskDashboard` y `GoalDashboard` de forma que `recharts` no se incluya en el bundle inicial y solo se cargue al desplegar la sección.
- **FR-003**: `SettingsScreen` MUST cargar `jspdf` y `jspdf-autotable` mediante `import()` dinámico exclusivamente al invocar la exportación a PDF.
- **FR-004**: `framer-motion` MUST retirarse del código fuente (`ThemeProvider`, `Dashboard`) y de `package.json`, sustituyendo la animación de entrada por CSS nativo respetuoso con `prefers-reduced-motion`. La fuente sin uso `src/app/fonts/GeistVF.woff` MUST eliminarse.
- **FR-005**: `next.config.mjs` MUST desactivar `poweredByHeader` y devolver encabezados de seguridad HTTP (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) en todas las rutas.
- **FR-006**: La app MUST exponer un manifiesto PWA válido en `src/app/manifest.ts` (`display: "standalone"`, `theme_color`, `background_color`, íconos `192×192`, `512×512`, `maskable` y `shortcuts`), junto con íconos estáticos optimizados precacheados por el Service Worker.
- **FR-007**: `src/app/icon.tsx`, `src/app/apple-icon.tsx` y `src/app/opengraph-image.tsx` MUST emplear una marca vectorial coherente con la paleta cálida actual (`#FBF5EA`, `#3A2745`, `#8ED1A4`) sin el emoji `🌿`, corrigiendo `"Tu finanzas, sin complicaciones."` a `"Tus finanzas, sin complicaciones."`.
- **FR-008**: Todo el código de producción bajo `src/` MUST tener `0` invocaciones a `window.confirm`, `window.alert`, `confirm(` o `alert(`. Todas las confirmaciones destructivas MUST usar un componente accesible `ConfirmDialog` y todos los errores/avisos MUST renderizarse inline con `role="alert"`.
- **FR-009**: Ajustes → Perfil MUST ofrecer la acción secundaria *"Cerrar sesión y borrar datos locales"*, protegida por `ConfirmDialog`, que limpia IndexedDB y credenciales locales del dispositivo antes de cerrar sesión.
- **FR-010**: `useHideAmounts` MUST compartir estado reactivamente entre pantallas y aplicarse a los montos de Resumen, Finanzas (Movimientos, Regla 50/30/20, Préstamos) y Espacio Compartido, con un control `HideAmountsToggle` accesible en Finanzas además de Resumen.
- **FR-011**: No se MUST agregar ninguna dependencia runtime nueva (Principios I y VII), todo copy MUST usar español latinoamericano neutro con tuteo y sin voseo (Principio VI) y toda la app MUST seguir operando 100% offline (Principios V y XII).

## Success Criteria *(mandatory)*

- **SC-001**: El First Load JS de `/` tras `pnpm build` se reduce de forma medible frente a la línea base de 583 kB (objetivo: < 350 kB, con `jsPDF` y `recharts` fuera del chunk inicial de `/`).
- **SC-002**: `0` ocurrencias de `window.confirm`, `window.alert`, `framer-motion` y `GeistVF.woff` en el repositorio.
- **SC-003**: `pnpm test` (incluyendo contraste AA, guardia de tipografía, guardia de voseo y nuevos tests de headers, `ConfirmDialog`, modo discreto y borrado local), `pnpm lint`, `npx tsc --noEmit` y `pnpm build` pasan con `0` errores.
- **SC-004**: En el servidor de producción local (`next start`), las respuestas incluyen los 6 encabezados de seguridad y omiten `X-Powered-By`; `/manifest.webmanifest`, `/apple-icon`, `/icon` y `/opengraph-image` devuelven `200`; y la app carga y opera tras recargar en modo offline.

## Assumptions

- Las rutas públicas (`/`, `/privacidad`, `/terminos`) y la separación hacia `/app` corresponden a la siguiente spec (`016-landing-publica-login-seo`); esta spec mantiene `start_url: "/"` en `manifest.ts` para no romper el flujo actual hasta implementar la `016`.
- El Service Worker precachea todos los assets de `.next/static` y `public/icons/` para garantizar que los chunks diferidos (`jsPDF`, `recharts` y pantallas) sigan disponibles sin conexión.
