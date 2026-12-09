# Checklist de migración: `legacy/` → Next.js

Objetivo: llevar las 5 páginas de `legacy/` al proyecto Next (App Router, TypeScript, Tailwind v4) en pasos **atómicos** (una PR = un ítem) y **desacoplados** (la lógica no depende de la UI, la UI no depende de `localStorage`).

## Reglas

- Una PR por ítem. Rama nueva desde `main` actualizado (`feat/<id>-<nombre>`), PR contra `main` (ver `AGENTS.md`).
- Cada ítem deja `pnpm build` en verde y no rompe páginas existentes.
- Un ítem solo puede depender de ítems anteriores marcados con `←`. Si no tiene `←`, puede hacerse en paralelo.
- Lógica pura (transposición, capo, orden) vive en `lib/`, sin React ni `window`, para poder probarla aislada.
- Persistencia solo a través de `lib/storage` (nunca `localStorage` directo en componentes). Claves con prefijo `cancionero_`.
- Componentes de UI reciben datos y callbacks por props; no leen stores ni rutas salvo los "contenedores" de cada página.
- Al terminar de migrar una página, borrar su HTML de `legacy/` en la misma PR.
- Referencias a `legacy/*.html` indican la sección a portar (ver comentarios `COMPONENT:` / `SECTION:`).

---

## Fase 0 · Fundamentos

- [ ] **F0.1 Tokens y utilidades de estilo**: portar `no-scrollbar` y fuente mono (`JetBrains Mono`) a `app/globals.css`. Estilos `animate-fade-in` si se usan.
- [ ] **F0.2 Tipos de dominio** `lib/types.ts`: `Song`, `Section`, `Line`, `ChordToken`, `Setlist`, `SetlistEntry` (`songId`, `key`, `capo`), `Preferences`. Sin lógica.
- [ ] **F0.3 Capa de storage** `lib/storage.ts` ← F0.2: `readJSON/writeJSON/remove` seguros (try/catch, SSR-safe) + hook `useStoredState(key, initial)` que evita errores de hidratación.
- [ ] **F0.4 Datos mock de canciones** `data/songs.ts` ← F0.2: extraer el catálogo de `legacy/index.html` (8 canciones) y el contenido ChordPro de `legacy/song.html`. Exponer `getSongs()`, `getSong(id)` (interfaz reemplazable por API/DB).
- [ ] **F0.5 Tema persistente**: unificar la clave `cancionero_theme` usando `lib/storage` ← F0.3 (hoy `ThemeToggle` y el script del layout la leen por separado).

## Fase 1 · Lógica pura (`lib/`, sin UI)

- [ ] **F1.1 Transposición** `lib/chords/transpose.ts` ← F0.2: `transposeChord`, escalas con sostenidos/bemoles, acordes con bajo (`C/G`). Portar de `legacy/song.html` (`transposeChordRaw`, `transposeChord`).
- [ ] **F1.2 Notación americana/latina** `lib/chords/notation.ts` ← F1.1: `formatChord(chord, 'american' | 'latin')`, `getSpanishChordTitle`.
- [ ] **F1.3 Capo** `lib/chords/capo.ts` ← F1.1: `analyzeCapoOptions`, recomendaciones (acordes abiertos vs cejilla).
- [ ] **F1.4 Diagramas de acordes** `lib/chords/shapes.ts` + `data/chord-shapes.ts` ← F1.1: datos de formas y `renderGuitarSVG` como función pura que devuelve datos (no HTML).
- [ ] **F1.5 Operaciones de setlist** `lib/setlists.ts` ← F0.2: `moveEntry`, `removeEntry`, `changeEntryKey`, `addSong`, `createSetlist`, inmutables.
- [ ] **F1.6 Búsqueda y filtros del catálogo** `lib/catalog.ts` ← F0.2: filtrar por texto (título, artista, letra, tono), píldoras (favoritas, adoración, júbilo) y agrupar por letra.
- [ ] **F1.7 Pruebas unitarias de F1.\***: configurar Vitest (`pnpm test`) y cubrir transposición, notación, capo, setlists y catálogo.

## Fase 2 · Estado compartido (stores)

Cada store expone un hook y no conoce la UI.

- [ ] **F2.1 Preferencias** `lib/stores/preferences.ts` ← F0.3: clave `cancionero_preferences` `{ role, notation, accidentals, baseFontSize }` (ver TODO en `legacy/settings.html`, sección 2).
- [ ] **F2.2 Setlists** `lib/stores/setlists.ts` ← F0.3, F1.5: lista, setlist activo, seleccionado; persistencia.
- [ ] **F2.3 Recientes** `lib/stores/recent-songs.ts` ← F0.3: últimas canciones abiertas con su último tono.
- [ ] **F2.4 Contador de setlists en navbar** ← F2.2: reemplazar el `SETLIST_COUNT = 5` fijo de `components/Navbar.tsx`.

## Fase 3 · Componentes UI compartidos (presentacionales)

- [ ] **F3.1 Primitivas** `components/ui/`: `Button`, `IconButton`, `Pill`, `SegmentedControl`, `Card`, `Toast`.
- [ ] **F3.2 `Modal`/`Drawer` base** ← F3.1: overlay, cierre con Esc y clic fuera, foco atrapado, sin lógica de negocio.
- [ ] **F3.3 `SongRow` y `SongCard`** ← F3.1, F0.2: título, artista, tono, tags; datos y callbacks por props.
- [ ] **F3.4 `AddToSetlistModal`** ← F3.2, F2.2: checkboxes de setlists (de `legacy/index.html` y `legacy/song.html`, un solo componente).
- [ ] **F3.5 `ChordDiagram`** ← F1.4: SVG como componente React.

## Fase 4 · Páginas (una por PR; cada una borra su HTML de `legacy/`)

### 4A · Ajustes (`/settings`) — `legacy/settings.html`
- [ ] **P-A1 Preferencias de lectura** ← F2.1, F3.1: perfil, notación (aquí vive el selector que se quitó del navbar), alteraciones, tamaño base.
- [ ] **P-A2 Respaldo de datos** ← F0.3, F3.1: exportar/importar JSON de claves `cancionero_*`.
- [ ] **P-A3 Offline y actualización** ← F3.1: limpiar solo Cache Storage, nunca `localStorage`; PWA (service worker) como ítem aparte.
- [ ] **P-A4 Comunidad / solicitar canción** ← F3.1.
- [ ] **P-A5 Exportar PDF** ← F0.4, F1.1, F1.2, F2.2: `jspdf` o `pdfmake`, índice navegable, formatos `full | compact | lyrics`. Ver TODO en la sección 1. Ítem más grande: dividir en portada/índice y render de canciones.
- [ ] **P-A6 Eliminar `legacy/settings.html`** al completar A1–A5.

### 4B · Explorar (`/`) — `legacy/index.html`
- [ ] **P-B1 Buscador y filtros** ← F1.6, F3.1.
- [ ] **P-B2 Catálogo alfabético** ← F1.6, F3.3, F3.4.
- [ ] **P-B3 Banner de setlist activo** ← F2.2.
- [ ] **P-B4 Acceso rápido a recientes** ← F2.3, F3.3.
- [ ] **P-B5 Eliminar `legacy/index.html`.**

### 4C · Canción (`/song/[id]`) — `legacy/song.html`
- [ ] **P-C1 Ruta y cabecera** ← F0.4, F2.3: `SongHeaderBar`, 404 si no existe el id.
- [ ] **P-C2 Hoja con acordes (vista completa)** ← F1.1, F1.2, F2.1: `ChordProLyricsSheet`.
- [ ] **P-C3 Vista compacta (mapa de acordes)** ← P-C2.
- [ ] **P-C4 Barra flotante** ← P-C2: transposición, capo, tamaño de fuente, mostrar/ocultar acordes, vista compacta.
- [ ] **P-C5 Popover de diagrama de acorde** ← F3.5, F3.2.
- [ ] **P-C6 Agregar a setlist** ← F3.4.
- [ ] **P-C7 Eliminar `legacy/song.html`.**

### 4D · Setlists (`/setlists`) — `legacy/setlists.html`
- [ ] **P-D1 Pestañas y crear setlist** ← F2.2, F3.2.
- [ ] **P-D2 Cabecera del setlist seleccionado** (marcar como activo, eliminar) ← P-D1.
- [ ] **P-D3 Lista ordenada de canciones** (mover, cambiar tono, quitar) ← F1.5, F3.3.
- [ ] **P-D4 Agregar canción desde el catálogo** ← F1.6, F3.2.
- [ ] **P-D5 Eliminar `legacy/setlists.html`.**

### 4E · Modo Atril (`/live`) — `legacy/live.html`
- [ ] **P-E1 Layout sin navbar global**: route group `(live)` con `LiveMinimalHeader`.
- [ ] **P-E2 Render de la canción actual y navegación** ← F1.1, F2.2, P-C2 (reutilizar `ChordProLyricsSheet`).
- [ ] **P-E3 Barra flotante** (transposición, fuente, acordes, compacto) ← P-E2. Reutilizar la lógica de P-C4 en un hook compartido `useSongViewState`.
- [ ] **P-E4 Drawer del setlist** + canción espontánea ← F3.2, F1.6.
- [ ] **P-E5 Sidebar anclable** (clave `cancionero_live_sidebar_pinned`) ← P-E4.
- [ ] **P-E6 Eliminar `legacy/live.html`** y, con todo migrado, la carpeta `legacy/`.

## Fase 5 · Cierre

- [ ] **F5.1 Wake Lock real** (`navigator.wakeLock`) en Modo Atril; se quitó del navbar y no estaba migrado.
- [ ] **F5.2 Reemplazar Tailwind CDN/HTML estático**: confirmar que no quedan referencias a `legacy/` ni `.html` en enlaces.
- [ ] **F5.3 Accesibilidad y responsive**: revisión de foco, `aria-*` y móvil (barra inferior).
- [ ] **F5.4 README**: instrucciones de `pnpm dev/build/test` y estructura de carpetas.

## Orden sugerido

`F0.1 → F0.2 → (F0.3, F0.4) → F1.1 → F1.2 → F1.7` y luego en paralelo: stores (F2.\*), UI (F3.\*) y las fases 4A/4B/4D. 4C y 4E van al final porque comparten la hoja de canción.
