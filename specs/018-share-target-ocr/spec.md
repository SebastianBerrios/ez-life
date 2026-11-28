# Feature Specification: PWA Share Target y Lectura OCR Gratuita de Comprobantes (Yape / Plin / Boletas)

**Feature Branch**: `018-share-target-ocr`  
**Created**: 2026-11-27  
**Status**: Approved (Plan Maestro Fase 4)  
**Constitutional Alignment**: v2.1.0 (Principios I, II, III, IV, V, VI, VII, VIII, XII)

## Contexto y Motivación

En Perú, gran parte del gasto diario ocurre vía **Yape**, **Plin**, transferencias móviles y boletas impresas. Registrar esos pagos manualmente después de salir de la app bancaria genera fricción y olvidos. A diferencia de soluciones basadas en bots externos de WhatsApp o APIs pagas en la nube que leen datos sensibles en servidores de terceros, `ez-life` ofrece captura directa desde el menú **Compartir** del sistema operativo (PWA Web Share Target) y desde un selector de imagen universal (compatible con iOS, Android y escritorio), ejecutando el reconocimiento óptico de caracteres (**OCR**) **100% en el dispositivo del usuario**, de forma gratuita y sin subir imágenes a ningún servidor.

## Justificación de Dependencia Runtime (Principios I y VII)

- **`tesseract.js`** (licencia Apache-2.0, 100% gratuita, ejecución client-side vía WebAssembly + Web Worker):
  - Un motor OCR real para texto en español supera ampliamente el umbral de 50 líneas del Principio VII.
  - Se importa **exclusivamente de forma dinámica (`import('tesseract.js')`)** dentro de `src/infrastructure/ocr/receiptOcrClient.ts` cuando el usuario comparte o selecciona una imagen, evitando agregar peso al First Load JS de `/` y `/app`.
  - Privacidad total: la imagen nunca sale del navegador ni se almacena en IndexedDB ni en Supabase.

## Historias de Usuario y Requisitos Funcionales

### US1 — Compartir comprobante desde Yape/Plin hacia ez-life (PWA Web Share Target)
- **FR-001**: `src/app/manifest.ts` DEBE declarar `share_target` con `action: '/share-target'`, `method: 'POST'`, `enctype: 'multipart/form-data'` y aceptación de archivos `image/jpeg`, `image/png`, `image/webp` bajo el campo `receipt`.
- **FR-002**: `scripts/service-worker.js` DEBE interceptar `POST /share-target` en el mismo origen, extraer el archivo `receipt` del `FormData`, almacenarlo temporalmente en un caché efímero `ez-life-shared-inbox` (clave `/shared-receipt`, máximo 1 imagen) y responder `303 See Other` hacia `/app?shared_receipt=1`. Si no viene archivo válido, redirige a `/app?action=new-expense`.
- **FR-003**: `MainFlow.tsx` DEBE detectar `?shared_receipt=1` cuando `step === 'app'`, abrir `QuickRecordSheet` en la pestaña de gasto pasando la señal de comprobante compartido pendiente y limpiar el parámetro de la URL con `window.history.replaceState`.

### US2 — Selector universal de captura/boleta + OCR client-side lazy
- **FR-004**: `MovementForm.tsx` (en modo creación y cuando el tipo no es `TRANSFER`) DEBE ofrecer una acción discreta **"Leer captura / boleta"** (`<input type="file" accept="image/jpeg,image/png,image/webp">`) accesible en iOS, Android y escritorio.
- **FR-005**: `src/infrastructure/ocr/receiptOcrClient.ts` DEBE validar el tipo MIME y tamaño máximo (`<= 5 MB`), consumir y eliminar inmediatamente el caché efímero `ez-life-shared-inbox` cuando provenga de Share Target, y ejecutar `tesseract.js` (`spa`) de forma diferida reportando progreso al usuario.
- **FR-006**: Mientras el usuario revisa el formulario, se DEBE mostrar la vista previa de la imagen compartida/seleccionada (liberando el `ObjectURL` al limpiar o desmontar) y el resultado detectado. El formulario **NUNCA guarda automáticamente**: siempre requiere confirmación humana.

### US3 — Parser determinístico para Yape, Plin y boletas peruanas
- **FR-007**: Crear función pura `parseReceiptOcrText(rawText, now)` en `src/core/use-cases/parseReceiptOcrText.ts` (Principio III), sin dependencias de UI ni de red.
- **FR-008**: Reconocer formatos reales de:
  - **Yape**: `"¡Yapeaste!"` / `"Yapeaste"` (`EXPENSE`), `"Te yapearon"` (`INCOME`), montos `S/ 25.00` o `S/. 1,250.50`, destinatario/remitente, fecha en formato `DD/MM/YYYY` o `27 nov. 2026`, pista de cuenta `'yape'`.
  - **Plin**: `"Plin"`, `"Pagaste"` / `"Enviaste"` (`EXPENSE`), `"Recibiste"` / `"Te plinearon"` (`INCOME`), montos `S/`, pista de cuenta `'plin'`.
  - **Vouchers bancarios y boletas**: palabras clave `TOTAL`, `IMPORTE TOTAL`, `MONTO`, `BCP`, `Interbank`, `BBVA`, `Scotiabank`, seleccionando el importe total cuando existan subtotales o IGV.
- **FR-009**: Todos los montos devueltos DEBEN estar en **enteros (céntimos)** (Principio VIII).
- **FR-010**: Al aplicar el resultado en `MovementForm.tsx`, se cruzan las pistas (`accountHint`, `description`) contra las cuentas activas y categorías de gasto del usuario reutilizando la lógica pura de matching offline.

### US4 — Degradación elegante sin conexión (Principios V y XII)
- **FR-011**: Si el dispositivo está offline y los archivos de entrenamiento de `tesseract.js` no están en caché (o si el OCR falla por cualquier motivo), la app NO debe mostrar errores bloqueantes ni colgar la UI: mantiene visible la miniatura del comprobante sobre el formulario con un aviso claro en español neutro (*"No pudimos leer el texto automáticamente (puede que estés sin conexión). Revisa tu captura arriba y completa los datos abajo."*) para que el usuario transcriba y guarde offline.

### Seguridad HTTP (CSP)
- **FR-012**: Actualizar `buildSecurityHeaders()` en `next.config.mjs` para permitir la ejecución del Web Worker y módulo WebAssembly de `tesseract.js` de forma segura:
  - `worker-src 'self' blob:`
  - `script-src`: agregar `'wasm-unsafe-eval'` (sin habilitar `'unsafe-eval'` de JS en producción) y `https://cdn.jsdelivr.net` (worker/core oficial de Tesseract).
  - `connect-src`: agregar `https://cdn.jsdelivr.net` y `data:` (descarga on-demand del modelo `spa.traineddata.gz`).

## Criterios de Éxito y Verificación

- **SC-001**: Tests unitarios en `src/core/use-cases/parseReceiptOcrText.test.ts` cubriendo Yape enviado/recibido, Plin, boleta con subtotal/IGV/total, fechas en español y textos sin monto.
- **SC-002**: Tests de UI en `src/presentation/components/MovementForm.receipt.test.tsx` verificando carga de imagen, prellenado tras OCR exitoso y degradación offline con miniatura visible y guardado manual exitoso.
- **SC-003**: `src/nextConfig.headers.test.ts` verifica `share_target` en `manifest()` y la CSP actualizada sin `'unsafe-eval'` en producción.
- **SC-004**: `next build` + `build-offline-cache.mjs` confirman que `tesseract.js` queda fuera del bundle inicial de `/` y `/app`, y todos los guardias (`voseoGuard`, `typographyGuard`, `tokens.contrast`) pasan con 0 errores.
