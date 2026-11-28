# Feature Specification: Landing Pública, Separación `/app`, Rediseño de Login, Páginas Legales y SEO Completo

**Feature Branch**: `016-landing-publica-login-seo`

**Created**: 2026-11-27

**Status**: Approved (Plan Maestro aprobado por el usuario)

**Input**: Bloque 2 del plan maestro de lanzamiento público: separar la landing pública (`/`) del app shell (`/app`), rediseñar `LoginScreen` con vista previa del producto y enlaces legales reales, crear `/privacidad` y `/terminos` conformes a la Ley N° 29733 (Perú), implementar SEO técnico completo (`robots.ts`, `sitemap.ts`, JSON-LD `SoftwareApplication` y `FAQPage`, metadata por ruta) y actualizar el Service Worker y el manifest PWA para soportar múltiples rutas offline.

Constitución aplicable: v2.1.0. **Cero nuevas dependencias runtime** (Principios I y VII). Sin cambios de reglas de negocio, modelo de datos ni sincronización (Principios V y XII). Dinero en enteros, solo PEN (Principio VIII). Copy en español latinoamericano neutro con tuteo y sin voseo (Principio VI). Sin cifras de usuarios inventadas ni etiquetas de planes ficticios (Spec 010).

## Problema

Actualmente la ruta raíz `/` renderiza directamente `<MainFlow />` (mostrando una tarjeta mínima de login OAuth a cualquier visitante nuevo):

1. Un usuario nuevo no entiende qué hace ez-life, cómo funciona sin internet ni cómo protege su privacidad antes de iniciar sesión.
2. El aviso `"Al continuar, aceptas los términos y la política de privacidad."` en `LoginScreen` es texto plano sin enlaces y no existen páginas reales `/privacidad` ni `/terminos` (requisito legal en Perú y requisito para verificación OAuth).
3. Los buscadores no encuentran contenido público indexable, ni `robots.txt`, ni `sitemap.xml`, ni datos estructurados JSON-LD, ni metadatos canónicos por ruta.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Landing pública ligera y clara en `/` (Priority: P1)

Como visitante que llega por primera vez a ez-life, quiero ver en `/` una página clara, rápida y coherente con el lenguaje visual cálido de la app que explique qué hace ez-life, muestre una vista previa de ejemplo, responda preguntas frecuentes y me permita entrar a `/app` con un clic.

**Acceptance Scenarios**:

1. **Given** un visitante abre `/`, **When** la página carga, **Then** ve la barra de navegación, el hero con propuesta de valor y CTA *"Empezar gratis"* hacia `/app`, una vista previa etiquetada como *"Vista de ejemplo"*, los bloques de cómo funciona, funciones clave, privacidad, preguntas frecuentes y pie de página con enlaces legales.
2. **Given** un usuario que ya tiene sesión local en el dispositivo visita `/`, **When** la página se hidrata, **Then** el botón principal se adapta a *"Abrir mi app"* hacia `/app`; si llegan parámetros de callback OAuth (`?code=` o `#access_token=`) a `/`, se redirigen automáticamente a `/app` sin perder la sesión.
3. **Given** la compilación de producción (`pnpm build`), **When** se inspecciona `/` frente a `/app`, **Then** `/` es un Server Component estático sin arrastrar Dexie, Supabase, `recharts` ni `jsPDF` en su First Load JS.

---

### User Story 2 - App shell en `/app` y LoginScreen rediseñado con enlaces legales (Priority: P1)

Como usuario que entra a `/app` sin sesión, quiero ver una pantalla de acceso limpia y confiable que recuerde las garantías clave de ez-life, me permita volver al inicio y enlace a Términos y Política de privacidad reales antes de autenticarse con Google o GitHub.

**Acceptance Scenarios**:

1. **Given** el usuario abre `/app` sin sesión activa, **When** renderiza `LoginScreen`, **Then** ve el encabezado con `ez·life`, una vista contextual con garantías de privacidad y modo offline, botones de Google y GitHub que llaman `signInWithOAuth` con `redirectTo` apuntando a `/app`, enlace *"Volver al inicio"* (`/`) y enlaces clicables a `/terminos` y `/privacidad`.
2. **Given** la PWA instalada se abre desde el ícono o desde sus accesos directos, **When** navega a `/app` (incluso sin internet tras el primer uso online), **Then** el Service Worker sirve `/app` desde caché sin errores.

---

### User Story 3 - Páginas legales conformes a Perú (`/privacidad` y `/terminos`) (Priority: P1)

Como usuario en Perú o revisor de OAuth, quiero consultar políticas claras y accesibles en `/privacidad` y `/terminos` que expliquen qué datos se almacenan en el dispositivo y en la nube, cómo ejercer derechos ARCO (Ley N° 29733) y las condiciones de uso del servicio.

**Acceptance Scenarios**:

1. **Given** el usuario navega a `/privacidad` o `/terminos`, **When** carga la página, **Then** muestra un documento estructurado con encabezados semánticos, botón de regreso a `/`, metadata propia y diseño coherente en modo claro y oscuro.

---

### User Story 4 - SEO técnico completo y datos estructurados (Priority: P1)

Como dueño del producto orientado a lanzamiento público, quiero que los buscadores y redes sociales indexen correctamente las páginas públicas, excluyan las rutas privadas (`/app`) y comprendan la app mediante JSON-LD.

**Acceptance Scenarios**:

1. **Given** un rastreador solicita `/robots.txt` y `/sitemap.xml`, **When** responde el servidor, **Then** `/robots.txt` permite `/` y excluye `/app` y `/api/`, y `/sitemap.xml` enumera `/`, `/privacidad` y `/terminos`.
2. **Given** el HTML renderizado de `/`, **When** se inspeccionan sus metadatos y scripts, **Then** incluye título, descripción, `canonical`, Open Graph `es_PE`, Twitter Card y JSON-LD válido de `SoftwareApplication` y `FAQPage`; mientras `/app` declara `noindex, nofollow`.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `src/app/app/page.tsx` MUST alojar `<MainFlow />` con `metadata` específica (`robots: { index: false, follow: false }`).
- **FR-002**: `src/app/page.tsx` MUST implementar la landing pública como Server Component estático usando la paleta cálida y tipografías `Fredoka` + `Figtree` (sin `uppercase`, sin `font-mono`, sin métricas falsas de usuarios ni planes ficticios), con contraste AA y objetivos táctiles ≥ 44 px en todos los botones y enlaces interactivos.
- **FR-003**: Un componente cliente mínimo en `/` MUST detectar sesión local activa (`getLocalAccount()`) para ajustar el CTA a *"Abrir mi app"* y reenviar callbacks OAuth legados (`?code=`, `#access_token=`) hacia `/app`.
- **FR-004**: `LoginScreen` MUST presentar un diseño dividido en escritorio (contexto + garantías a la izquierda, acceso OAuth a la derecha) y limpio en móvil, pasar `options: { redirectTo: `${window.location.origin}/app` }` a `signInWithOAuth`, e incluir enlaces `<Link>` reales hacia `/terminos`, `/privacidad` y `/`.
- **FR-005**: `src/app/privacidad/page.tsx` y `src/app/terminos/page.tsx` MUST existir con copy en español latinoamericano neutro (tuteo, sin voseo), cubriendo almacenamiento local IndexedDB, sincronización Supabase, OAuth, derechos ARCO (Ley N° 29733 — Perú) y condiciones de uso.
- **FR-006**: `src/app/robots.ts` y `src/app/sitemap.ts` MUST generarse con las convenciones nativas de Next.js App Router (0 dependencias).
- **FR-007**: `src/app/page.tsx` MUST emitir JSON-LD válido (`SoftwareApplication` + `FAQPage`) con contenido sincronizado con las preguntas visibles en la página.
- **FR-008**: `src/app/manifest.ts` MUST actualizar `start_url` a `"/app"` y los `shortcuts` a `"/app?action=new-expense"`, `"/app?route=finances"` y `"/app?route=control"`.
- **FR-009**: `scripts/build-offline-cache.mjs` y `scripts/service-worker.js` MUST precachear `/`, `/app`, `/privacidad` y `/terminos` y responder navegación offline para cualquiera de estas rutas sin interferir con callbacks OAuth.

## Success Criteria *(mandatory)*

- **SC-001**: First Load JS de `/` < 120 kB (Server Component liviano); `/app` conserva la optimización de la Spec 015 (~330 kB).
- **SC-002**: `pnpm test`, `pnpm lint`, `tsc --noEmit` y `pnpm build` pasan con 0 errores (incluidos guardias de contraste AA, tipografía y voseo).
- **SC-003**: En servidor de producción local, `/`, `/app`, `/privacidad`, `/terminos`, `/robots.txt` y `/sitemap.xml` responden `200`, Lighthouse SEO y Accessibility ≥ 95 en `/`, y `/app` recarga correctamente con el servidor detenido en modo offline.
