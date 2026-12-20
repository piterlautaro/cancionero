# Checklist de migración: `legacy/` → Next.js

Objetivo: llevar las 5 páginas de `legacy/` al proyecto Next (App Router, TypeScript, Tailwind v4) en pasos **atómicos** (una PR = un ítem) y **desacoplados** (la lógica no depende de la UI, la UI no depende de `localStorage`).

`legacy/` es **referencia visual y funcional**, no código a copiar. Cada página se **adapta por componentes a Next**; no se traslada el HTML tal cual.

## Reglas

- Una PR por ítem. Rama nueva desde `main` actualizado (`feat/<id>-<nombre>`), PR contra `main` (ver `AGENTS.md`).
- Cada ítem deja `pnpm build` en verde y no rompe páginas existentes.
- Un ítem solo puede depender de ítems **anteriores** de este documento, y todas sus dependencias están declaradas con `←`. Un ítem sin `←` no depende de ninguno y puede hacerse en cualquier momento.
- **No se borra ningún archivo de `legacy/`.** El borrado lo hace el humano.
- Adaptación por componentes (no copia del HTML):
  - Descomponer cada página en componentes React pequeños y reutilizables (los comentarios `COMPONENT:` / `SECTION:` de `legacy/` sirven de guía, no de límite).
  - Server Components por defecto; `"use client"` solo en componentes con estado o eventos.
  - Sin `innerHTML`, sin `<script>` globales de lógica de página (única excepción: el script inline del layout que aplica el tema antes de pintar, para evitar el parpadeo), sin `onclick` en línea, sin Tailwind por CDN. El estado vive en React y la navegación usa `next/link`.
  - Se pueden mejorar nombres, estructura y accesibilidad; se mantiene el comportamiento y el aspecto.
- Lógica pura (transposición, capo, orden, parser) vive en `lib/`, sin React ni `window`. Cada ítem de lógica **incluye sus propias pruebas** (Vitest, F0.3).
- Persistencia solo a través de `lib/storage` (nunca `localStorage` directo en componentes). Claves con prefijo `cancionero_`.
- Componentes de UI reciben datos y callbacks por props; solo los "contenedores" de cada página leen stores, rutas o canciones.
- Las canciones viven en archivos ChordPro (`content/songs/*.cho`), no en los HTML. Los HTML de `legacy/` son solo un ejemplo del formato y de la vista.
- ChordPro es la fuente de datos; `data-chord` y los nodos interactivos son solo la salida del render. Nunca se escribe `data-chord` a mano ni se lee del DOM como fuente: se genera siempre desde la `Song` parseada. En `legacy/` esos atributos están escritos a mano solo para simular el resultado visual.

---

## Fase 0 · Fundamentos

- [x] **F0.1 Tokens y utilidades de estilo**: portar `no-scrollbar` y fuente mono (`JetBrains Mono`) a `app/globals.css`. Estilos `animate-fade-in` si se usan.
- [x] **F0.2 Tipos de dominio** `lib/types.ts`: `Song`, `Section`, `Line`, `ChordToken`, `Setlist`, `SetlistEntry` (`songId`, `key`, `capo`), `Preferences`. Sin lógica.
- [x] **F0.3 Pruebas con Vitest**: configurar Vitest y el script `pnpm test`, con una prueba de humo.
- [x] **F0.4 Capa de storage** `lib/storage.ts` ← F0.2, F0.3: `readJSON/writeJSON/remove` seguros (try/catch, SSR-safe) + hook `useStoredState(key, initial)` que evita errores de hidratación.
- [x] **F0.5 Tema persistente** ← F0.4: unificar la clave `cancionero_theme` usando `lib/storage` (hoy `ThemeToggle` y el script del layout la leen por separado).

## Fase 1 · Lógica pura (`lib/`, sin UI)

- [x] **F1.1 Parser ChordPro** `lib/chordpro/parse.ts` ← F0.2, F0.3: convierte el texto `.cho` en `Song`. Soporta acordes en línea (`[C]`, `[G/B]`), directivas de metadatos (`title`, `artist`, `key`, `tempo`, `capo`, `tag`) y secciones (`start_of_verse`, `start_of_chorus`, `start_of_bridge`).
- [x] **F1.2 Carpeta de canciones y loader** `content/songs/*.cho` + `lib/songs.ts` ← F1.1: solo servidor. Expone `getSongs()` y `getSong(id)`, con `id` = nombre del archivo. Incluye 2 canciones de ejemplo; el resto las agrega el humano. `legacy/song.html` y `legacy/index.html` son solo un ejemplo del contenido esperado, no la fuente.
- [x] **F1.3 Transposición** `lib/chords/transpose.ts` ← F0.2, F0.3: `transposeChord`, escalas con sostenidos/bemoles, acordes con bajo (`C/G`). Referencia: `transposeChordRaw` y `transposeChord` en `legacy/song.html`.
- [x] **F1.4 Notación americana/latina** `lib/chords/notation.ts` ← F1.3: `formatChord(chord, 'american' | 'latin')`, `getSpanishChordTitle`.
- [x] **F1.5 Capo** `lib/chords/capo.ts` ← F1.3: `analyzeCapoOptions`, recomendaciones (acordes abiertos vs cejilla).
- [x] **F1.6 Diagramas de acordes** `lib/chords/shapes.ts` + `data/chord-shapes.ts` ← F1.3: datos de formas y una función pura que devuelve la geometría del diagrama (no HTML).
- [x] **F1.7 Operaciones de setlist** `lib/setlists.ts` ← F0.2, F0.3: `moveEntry`, `removeEntry`, `changeEntryKey`, `addSong`, `createSetlist`, inmutables.
- [x] **F1.8 Búsqueda y filtros del catálogo** `lib/catalog.ts` ← F0.2, F0.3: filtrar por texto (título, artista, letra, tono), píldoras (favoritas, adoración, júbilo) y agrupar por letra.

## Fase 2 · Estado compartido (stores)

Cada store expone un hook y no conoce la UI.

- [x] **F2.1 Preferencias** `lib/stores/preferences.ts` ← F0.4: clave `cancionero_preferences` `{ role, notation, accidentals, baseFontSize }` (ver TODO en `legacy/settings.html`, sección 2).
- [x] **F2.2 Setlists** `lib/stores/setlists.ts` ← F0.4, F1.7: lista, setlist activo, seleccionado; persistencia.
- [x] **F2.3 Recientes** `lib/stores/recent-songs.ts` ← F0.4: últimas canciones abiertas con su último tono.
- [x] **F2.4 Contador del navbar** ← F2.2: reemplazar el `SETLIST_COUNT = 5` fijo de `components/Navbar.tsx` por la cantidad de canciones del setlist activo (0 si no hay ninguno), como en `legacy/setlists.html`. No es la cantidad de setlists.

## Fase 3 · Componentes UI compartidos (presentacionales)

- [x] **F3.1 Primitivas** `components/ui/` ← F0.1: `Button`, `IconButton`, `Pill`, `SegmentedControl`, `Card`, `Toast`.
- [x] **F3.2 `Modal`/`Drawer` base** ← F3.1: overlay, cierre con Esc y clic fuera, foco atrapado, sin lógica de negocio.
- [x] **F3.3 `SongRow` y `SongCard`** ← F3.1, F0.2: título, artista, tono, tags; datos y callbacks por props.
- [x] **F3.4 `AddToSetlistModal`** ← F3.1, F3.2, F2.2: checkboxes de setlists; un solo componente para Explorar y Canción.
- [x] **F3.5 `ChordDiagram`** ← F1.6: SVG como componente React.

## Fase 4 · Páginas (una por PR de ítem; sin borrar HTML)

### 4A · Ajustes (`/settings`) — referencia: `legacy/settings.html`
- [x] **P-A1 Preferencias de lectura** ← F2.1, F3.1: perfil, notación (aquí vive el selector que se quitó del navbar), alteraciones, tamaño base.
- [x] **P-A2 Respaldo de datos** ← F0.4, F3.1: exportar/importar JSON de claves `cancionero_*`.
- [x] **P-A3 Offline y actualización** ← F3.1: limpiar solo Cache Storage, nunca `localStorage`; PWA (service worker) como ítem aparte.
- [x] **P-A4 Comunidad / solicitar canción** ← F3.1.
- [x] **P-A5 Exportar PDF** ← F1.2, F1.3, F1.4, F2.1, F2.2, F3.1: `jspdf`, índice navegable, formatos `full | compact | lyrics`. Ver TODO en la sección 1. Ítem grande: se divide en dos PRs:
  - [x] **P-A5a Portada e índice navegable**: `lib/pdf/booklet.ts` (alcance todas/setlist, orden, tono y capo, paginación del índice) + `lib/pdf/render-booklet.ts` (portada, índice con enlaces internos y una hoja de cabecera por canción) + `PdfExporter` en `/settings` (alcance y formato).
  - [x] **P-A5b Render de canciones** ← P-A5a, F1.3, F1.4, F2.1: cuerpo de cada canción según `format` (`full`: acordes alineados sobre la sílaba; `compact`: secciones con referencia de 4 palabras y progresión por línea; `lyrics`: solo letra), con tono/capo del setlist transpuestos y notación/alteraciones de las preferencias. Pasar a `buildIndex` el número real de hojas por canción (hoy `1`), saltos de página y retirar el aviso de «por ahora» de `PdfExporter`.

### 4B · Explorar (`/`) — referencia: `legacy/index.html`
- [x] **P-B1 Buscador y filtros** ← F1.2, F1.8, F3.1.
- [x] **P-B2 Catálogo alfabético** ← F1.2, F1.8, F3.3, F3.4, P-B1.
- [x] **P-B3 Banner de setlist activo** ← F2.2, F3.1.
- [x] **P-B4 Acceso rápido a recientes** ← F1.2, F2.3, F3.3.

### 4C · Canción (`/song/[id]`) — referencia: `legacy/song.html`
- [x] **P-C1 Ruta y cabecera** ← F1.2, F2.3, F3.1: `SongHeaderBar`, 404 si no existe el id.
- [x] **P-C2 Hoja con acordes (vista completa)** ← P-C1, F1.3, F1.4, F2.1: `ChordSheet` como componente que recibe una `Song` ya parseada. Renderiza cada acorde como un elemento interactivo con `data-chord`, alineado sobre su sílaba, y expone un callback `onChordClick(chord)`.
- [x] **P-C3 Vista compacta (mapa de acordes)** ← P-C2.
- [x] **P-C4 Barra flotante** ← P-C2, P-C3, F1.5, F2.1, F3.1: transposición, capo, tamaño de fuente, mostrar/ocultar acordes, vista compacta. Extrae el hook compartido `useSongViewState`.
- [x] **P-C5 Popover de diagrama de acorde** ← P-C2, P-C4, F1.3, F1.4, F3.2, F3.5: se abre desde `onChordClick(chord)` de `ChordSheet`; el acorde viene de la `Song`, no se lee del DOM. Recibe `semitones` y `capo` como props desde `useSongViewState`: muestra el acorde real (transposición) y la postura que se pisa (transposición menos capo), con la etiqueta "Postura X (Capo N)" cuando hay capo.
- [x] **P-C6 Agregar a setlist** ← P-C1, F3.4.

### 4D · Setlists (`/setlists`) — referencia: `legacy/setlists.html`
- [x] **P-D1 Pestañas y crear setlist** ← F2.2, F3.1, F3.2.
- [x] **P-D2 Cabecera del setlist seleccionado** (marcar como activo, eliminar) ← P-D1, F3.1.
- [x] **P-D3 Lista ordenada de canciones** (mover, cambiar tono, quitar) ← P-D1, F1.2, F1.4, F1.7, F3.3.
- [x] **P-D4 Agregar canción desde el catálogo** ← P-D1, F1.2, F1.7, F1.8, F3.2.

### 4E · Modo Atril (`/live`) — referencia: `legacy/live.html`
- [x] **P-E1 Layout sin navbar global** ← F0.1, F3.1: route group `(live)` con `LiveMinimalHeader`.
- [x] **P-E2 Render de la canción actual y navegación** ← P-E1, P-C2, F1.2, F1.3, F2.2: reutiliza `ChordSheet`.
- [x] **P-E3 Barra flotante** (transposición, fuente, acordes, compacto) ← P-E2, P-C4: reutiliza `useSongViewState`.
- [x] **P-E4 Drawer del setlist** + canción espontánea ← P-E2, F1.8, F3.2.
- [x] **P-E5 Sidebar anclable** (clave `cancionero_live_sidebar_pinned`) ← P-E4, F0.4.

## Fase 5 · Cierre

- [x] **F5.1 Wake Lock real** (`navigator.wakeLock`) en Modo Atril ← P-E2; se quitó del navbar y no estaba migrado.
- [x] **F5.2 Sin dependencias de HTML estático** ← todos los ítems de la Fase 4 (P-A1 a P-E5): confirmar que el proyecto no usa Tailwind por CDN, scripts globales de lógica de página (se permite solo el script anti-parpadeo del tema) ni enlaces a `.html`, y que nada importa desde `legacy/`.
- [x] **F5.3 Accesibilidad y responsive** ← todos los ítems de la Fase 4 (P-A1 a P-E5), F5.2: revisión de foco, `aria-*` y móvil (barra inferior), incluidos el popover de acordes (P-C5), las barras flotantes (P-C4, P-E3) y la vista compacta (P-C3).
- [x] **F5.4 README** ← F5.3: instrucciones de `pnpm dev/build/test`, estructura de carpetas y cómo agregar una canción en `content/songs/`.

## Fase 6 · Autonomía: programar desde el teléfono

Objetivo: poder pedir un ítem desde el móvil (sesión en la nube) y revisarlo y mergearlo con un toque, sin tocar código ni GitHub de escritorio. Es **independiente** de las Fases 0-5: los ítems sin `←` pueden hacerse en cualquier momento. Los marcados **(humano)** requieren configuración fuera del repo que no puede hacer un agente en la nube; el agente solo deja documentado qué hacer.

- [x] **X1 Preview por PR en Vercel** **(humano)**: conectar el repo a Vercel (framework Next.js, `pnpm`), con Preview Deployments por PR y comentario con la URL. Documentar en `README.md`/`AGENTS.md` la URL de producción y que el preview es el medio de revisión visual desde el móvil. Si hace falta, agregar `vercel.json` mínimo.
- [x] **X2 Plantilla de PR** `.github/pull_request_template.md`: ítem del checklist que implementa, resultado real de `pnpm install --frozen-lockfile && npx tsc --noEmit && pnpm test && pnpm build`, URL del preview, riesgo (bajo/medio/alto) y capturas si hay UI.
- [x] **X3 Pruebas de componentes** ← F0.3: Testing Library + `jsdom` en Vitest (por archivo, sin cambiar el entorno de `lib/`), con una prueba de ejemplo. Cada ítem de UI posterior debe traer su prueba de componente.
- [x] **X4 Smoke e2e** ← X1, X3, P-C1: Playwright con pocas pruebas de humo (cargar `/`, abrir una canción, `/setlists`) en un workflow de CI aparte, contra `pnpm build && pnpm start` o el preview. No debe volver frágil el CI principal.
- [x] **X5 Reglas de rama en `main`** **(humano)**: branch protection exigiendo los checks `CI` y `CodeRabbit`, PRs obligatorias y sin push directo a `main`. Documentar los nombres exactos de los checks.
- [x] **X6 Auto-merge opt-in** ← X2, X5: workflow o ajuste de GitHub que active auto-merge solo en PRs con la etiqueta `automerge`, que **solo pone el humano** y solo para riesgo bajo (datos, lógica pura con tests). Sigue exigiendo CI y CodeRabbit en verde sobre el HEAD. Las sesiones en la nube siguen sin mergear ni aprobar.
- [x] **X7 Guía de uso desde el móvil** ← X1, X2: sección en `AGENTS.md`/`README.md` con el prompt estándar (por ejemplo, "toma el siguiente ítem del checklist y abre la PR"), cómo revisar el preview, y qué pasos siguen siendo humanos (merge, UI sin cobertura de pruebas).
- [ ] **X8 Rutina programada (opcional)** ← X6, X7: tarea recurrente (skill `schedule`) que toma el siguiente ítem sin check y abre **una sola PR a la vez** (no se abre otra mientras haya una PR abierta del agente).
- [x] **X9 Consistencia del store entre pestañas** ← F2.*: `createPersistedStore` puede escribir sobre una instantánea desfasada (otra pestaña, restauración de backup en Ajustes, rollback de una importación fallida). Hay que distinguir «clave ausente» de «fallo de lectura» (`readJSON` en `lib/storage.ts` devuelve lo mismo para ambos) y decidir la política de relectura antes de escribir, sin perder cambios sin guardar. Revisar el flujo de `BackupManager`. Además, avisar en la UI cuando una escritura no se pudo persistir (por ejemplo, al crear una lista desde el modal de Explorar). Salió de la review de CodeRabbit de la PR P-B2; ahí se revirtió el intento de relectura previa.
- [x] **X10 Favoritas editables** ← F2.*, F3.3, P-B2: hoy «favorita» es solo un tag fijo de la canción (`.cho`) que `SongRow` muestra como estrella no interactiva y que usa la píldora «Favoritas». Crear un store persistido de favoritas (ids de canción, con `sanitize`), un control accesible para marcar y desmarcar desde `SongRow`/`CatalogList` y la página de canción, y hacer que el filtro «Favoritas» y la estrella lean de ese store (decidir si el tag del `.cho` se mantiene como valor inicial). Incluir pruebas del store y del componente. Salió de la review de CodeRabbit de la PR P-B2.
- [x] **X11 PWA instalable**: `app/manifest.ts`, iconos (`public/icons`, `app/apple-icon.png`), service worker `public/sw.js` (modo sin conexión) y botón «Descargar app» en Ajustes, visible solo en smartphones y tabletas y no si ya está instalada (`lib/pwa.ts`).

## Orden sugerido

1. `F0.1`, `F0.2`, `F0.3`, luego `F0.4 → F0.5`.
2. `F1.1 → F1.2` (parser y canciones) y en paralelo `F1.3 → (F1.4, F1.5, F1.6)`, `F1.7`, `F1.8`.
3. Stores (`F2.*`) y UI (`F3.*`), que dependen solo de lo anterior.
4. Páginas: 4A, 4B y 4D en paralelo. Luego 4C, y al final 4E, que reutiliza la hoja de canción (P-C2) y la barra (P-C4).
5. Cierre (`F5.*`).
6. Autonomía (`X*`): independiente de lo anterior, pero un agente que sigue la regla de `AGENTS.md` (primer ítem sin check, en orden) llegará a ella al final. Para adelantarla, pide el ítem de forma explícita (p. ej. "haz X2") o hazlo tú; `X1` y `X5` los hace siempre el humano. Conviene tener `X1` y `X2` pronto para revisar PRs desde el móvil.
