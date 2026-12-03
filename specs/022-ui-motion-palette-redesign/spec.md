# Feature Specification: Rediseño Visual Minimalista, Paleta Verde Salvia Pastel, Modo Oscuro Grafito y Sistema de Motion Nativo

**Feature Branch**: `022-ui-motion-palette-redesign`  
**Created**: 2026-12-03  
**Status**: Approved  
**Constitutional Alignment**: v3.0.0 (Principios I–XIII; dependencia runtime `motion` justificada explícitamente abajo; mantiene 100% offline-first y aritmética entera para dinero)

## Contexto y Diagnóstico

La interfaz actual utiliza una paleta cálida crema/ciruela (`#FBF5EA` en claro, `#241A2B` en oscuro) con tipografía redondeada (`Fredoka`), radios muy amplios (`28px`) y animaciones mínimas basadas únicamente en utilidades CSS básicas (`animate-pulse`, `fade-in`, `sheet-in`). Esto genera tres oportunidades de mejora claras:

1. **Tono visual y modo oscuro**: El fondo morado ciruela (`#241A2B`) del modo oscuro resulta pesado y distante de una app financiera minimalista y limpia. Reemplazarlo por neutros minerales en modo claro (`#F8FAF8` / `#FFFFFF`) y grafito bosque en modo oscuro (`#101512` / `#181E1B`) con bordes *hairline* sutiles aporta claridad y descanso visual.
2. **Identidad tipográfica y jerarquía**: Unificar la tipografía en `Figtree` (`tabular-nums`, *tracking* ajustado en titulares y cifras) junto a radios más nítidos (`20px`) elimina el aspecto lúdico de `Fredoka` y reduce el peso de fuentes cacheadas offline.
3. **Sensación nativa y motion graphics**: Sin indicadores deslizantes físicos, *swipe-to-dismiss* con inercia en hojas móviles, transiciones fluidas entre vistas/meses ni micro-interacciones SVG, la app se percibe como páginas web estáticas en lugar de una aplicación nativa de 120Hz.

## Justificación Constitucional de Nueva Dependencia (`motion`)

En cumplimiento del **Principio I** y **Principio VII** de `.specify/memory/constitution.md`:
- Se incorpora `motion` (Framer Motion, consumido exclusivamente con `<LazyMotion features={domMax}>` y componentes `m.*`) para soportar:
  - Físicas *spring* reales e interrumpibles (`SPRING_SNAPPY`, `SPRING_SMOOTH`, `SPRING_GENTLE`).
  - Indicadores compartidos entre pestañas y navegación (`layoutId`) en `Segmented`, `BottomNav`, barra lateral y `ThemeToggle`.
  - Gesto nativo *swipe-to-dismiss* con elasticidad y velocidad de arrastre en `SheetContent`.
  - Motion graphics SVG (`pathLength`) en `BrandMark` y `CheckButton`, e interpolación visual fluida en `AnimatedMoney` (manteniendo enteros en céntimos).
- Implementarlo manualmente excedería ampliamente el umbral de 50 líneas del Principio VII y requeriría replicar medición FLIP, gestos multi-puntero con inercia y sincronización de *reduced motion*. Todo el paquete se compila localmente en el bundle de Next.js y entra en el precaché del Service Worker (`public/sw.js`), preservando al 100% la operación offline-first (Principios V y XII).

## Requisitos Funcionales

- **FR-001 (Paleta Verde Salvia/Menta Pastel + Neutros Minerales)**:
  - Modo claro (`:root`): canvas `#F8FAF8` (`140 16% 97.5%`), tarjetas `#FFFFFF`, acento principal verde salvia pastel `#82CEA6` (`148 44% 66%`), tinta principal `#16221C` y bordes *hairline* `#DAE3DD`.
  - Modo oscuro (`.dark`): canvas grafito bosque `#101512` (`150 13% 7.2%`), tarjetas `#181E1B` (`150 12% 10.6%`), superficies elevadas `#202924` / `#2A352F`, bordes `#29352E`, acento menta pastel `#95DAB5` (`148 48% 72%`) y micro-iluminación superior *inset* en tarjetas y diálogos.
  - Pasteles semánticos 50/30/20: azul cielo (Necesidades), durazno suave (Deseos) y menta pastel (Ahorro).
- **FR-002 (Token `--primary-ink` y Contraste WCAG AA)**: Incorporar `--primary-ink` (`#206E48` en claro, `#95DAB5` en oscuro) para texto e íconos activos en verde sobre fondos claros u oscuros, garantizando relación de contraste >= 4.5:1 verificada en `src/tokens.contrast.test.ts`.
- **FR-003 (Tipografía Figtree Unificada y Radios Limpios)**: Unificar `font-heading`, `font-sans` y cifras métricas sobre `Figtree` (`tabular-nums`), retirar `Fredoka` de `layout.tsx` y `tailwind.config.ts`, y ajustar `--radius` de tarjetas a `1.25rem` (`20px`) con bordes *hairline* en `Card`, `Panel` y `CollapsibleSection`.
- **FR-004 (Activos de Marca y PWA)**: Actualizar `BrandMark.tsx` (con variante `animated` opcional), `icon.tsx`, `apple-icon.tsx`, `opengraph-image.tsx`, `manifest.ts`, `theme-provider.tsx` y `scripts/generate-pwa-icons.mjs` + PNGs generados a la nueva identidad grafito bosque + salvia pastel.
- **FR-005 (Motor Motion Global y Accesibilidad)**: Proveer `MotionProvider` (`<MotionConfig reducedMotion="user"><LazyMotion features={domMax}>`) en `RootLayout`, respetando automáticamente `prefers-reduced-motion`.
- **FR-006 (Indicadores Deslizantes Compartidos)**: Implementar píldora elástica con `layoutId` (`SPRING_SNAPPY`) en `Segmented`, `BottomNav` (móvil y desktop) y `ThemeToggle`.
- **FR-007 (Bottom Sheets Nativos con Swipe-to-Dismiss)**: Añadir *grabber handle* móvil y arrastre vertical con elasticidad y cierre por desplazamiento (`> 88px`) o velocidad (`> 480px/s`) en `SheetContent`, sin interferir con el scroll interno en desktop ni con los controles de accesibilidad de Base UI.
- **FR-008 (Transiciones de Vistas y Meses)**: Añadir `PageTransition` en `MainFlow`, `FinancesScreen`, `ControlPage` y `QuickRecordSheet`, y deslizamiento direccional en `MonthSelector`.
- **FR-009 (Motion Graphics de Datos y Acciones)**: Añadir `AnimatedMoney` en `BalanceHero` (interpolando céntimos enteros solo para renderizado, preservando Principio VIII), `MotionCheckIcon` SVG con trazado `pathLength` en `CheckButton`, `StaggerGroup`/`StaggerItem` en `Dashboard`, `Switch` elástico y `Skeleton` con *shimmer* GPU-acelerado.
- **FR-010 (Landing Pública y Login)**: Integrar `BrandMark` animado, halo pastel sutil en el hero y `LandingReveal` escalonado en `src/app/page.tsx` (preservando `page.tsx` como Server Component para SEO) y `LoginScreen.tsx`.

## Criterios de Éxito

- **SC-001**: `src/tokens.contrast.test.ts` pasa al 100% para `:root` y `.dark`, incluyendo `primary-ink / background` y `primary-ink / card`.
- **SC-002**: `src/typographyGuard.test.ts` y `src/voseoGuard.test.ts` pasan sin hallazgos.
- **SC-003**: Toda la suite `pnpm test` pasa al 100%.
- **SC-004**: `pnpm lint` termina con cero errores.
- **SC-005**: `pnpm build` compila limpio y genera `public/sw.js` con todos los chunks de `motion` y `Figtree` para funcionamiento offline.
- **SC-006**: No quedan hexadecimales legados (`#FBF5EA`, `#241A2B`, `#8ED1A4`) ni referencias a `font-fredoka` en código de producción.
