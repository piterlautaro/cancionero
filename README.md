# Cancionero

Cancionero de alabanzas: catálogo de canciones en formato [ChordPro](https://www.chordpro.org/) con transposición, capo, notación americana/latina, diagramas de acordes, setlists, Modo Atril (lectura en vivo) y exportación a PDF. Todo funciona en el navegador, sin base de datos: las canciones son archivos del repositorio y las preferencias y setlists se guardan en `localStorage`.

Es la migración a Next.js (App Router, TypeScript, Tailwind v4) de las páginas estáticas de `legacy/`.

## Requisitos

- Node 22 (`.nvmrc`; con nvm: `nvm use`).
- [pnpm](https://pnpm.io/) (la versión está fijada en `packageManager` de `package.json`). No uses npm ni yarn: el lockfile es `pnpm-lock.yaml`.

## Comandos

```bash
pnpm install     # instala dependencias
pnpm dev         # servidor de desarrollo en http://localhost:3000
pnpm build       # build de producción (incluye las canciones de content/songs/)
pnpm start       # sirve el build de producción
pnpm test        # pruebas (Vitest)
pnpm typecheck   # TypeScript sin emitir
pnpm e2e         # pruebas de humo con Playwright (construye y sirve la app; ver Pruebas)
```

Antes de abrir una PR se ejecuta lo mismo que el CI (`.github/workflows/ci.yml`):

```bash
pnpm install --frozen-lockfile && npx tsc --noEmit && pnpm test && pnpm build
```

Si `tsc` falla con tipos de rutas que ya no existen, borra la carpeta `.next` y vuelve a ejecutarlo.

## Estructura

```
app/
  (main)/           # con navbar y barra móvil: Explorar (/), /setlists, /settings, /song/[id]
  (live)/live/      # Modo Atril, sin navbar (pantalla completa)
  api/songs/[id]/   # JSON de una canción (lo usa el Modo Atril)
e2e/                # pruebas de humo de extremo a extremo (Playwright)
components/         # componentes React (catalog, song, songs, setlists, live, settings, ui…)
content/songs/      # canciones en ChordPro: un archivo .cho por canción
data/               # formas de acordes para los diagramas
lib/                # lógica pura y persistencia, con sus pruebas (*.test.ts)
  chordpro/         #   parser de ChordPro
  chords/           #   transposición, capo y notación
  pdf/              #   exportación a PDF
  stores/           #   stores persistidos en localStorage
legacy/             # páginas estáticas originales: solo referencia, no se modifica ni se importa
checklist.md        # plan de la migración
AGENTS.md           # instrucciones para agentes
```

Convenciones: los componentes de presentación no leen `localStorage` ni el servidor; los contenedores conectan los stores. `lib/songs.ts` usa `node:fs` y solo se importa desde el servidor. Las pruebas viven junto al código. Hay dos tipos (ver [Pruebas](#pruebas)).

## Pruebas

`pnpm test` ejecuta Vitest. El entorno por defecto es `node`, así que las pruebas de `lib/` no cargan React ni el DOM.

- **Lógica y SSR:** `*.test.ts`, junto al módulo. Los componentes de presentación se renderizan a HTML estático con `renderToStaticMarkup`.
- **Componentes con interacción:** `*.test.tsx`, con [Testing Library](https://testing-library.com/) (`@testing-library/react`, `user-event` y los matchers de `jest-dom`) sobre `jsdom`. El DOM se pide **por archivo**, con esta primera línea; el resto de la configuración está en `vitest.config.ts` y `vitest.setup.ts`:

```tsx
// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
```

Ejemplos: `components/song/ChordSheet.dom.test.tsx` y `components/song/ChordPopover.dom.test.tsx`. Busca elementos por rol y nombre accesible (`getByRole("button", { name: "C" })`) en vez de clases CSS.

- **Humo e2e:** `e2e/*.spec.ts`, con [Playwright](https://playwright.dev/) contra el build de producción. Son pocas (cargar `/`, abrir una canción, `/setlists`) y **no forman parte de `pnpm test`**. La primera vez instala el navegador: `pnpm exec playwright install chromium`; luego `pnpm e2e` hace `pnpm build`, arranca `pnpm start` en el puerto 3100 y ejecuta las pruebas. Si ya construiste, `E2E_SKIP_BUILD=1 pnpm e2e` se salta el build. En CI corren en el workflow aparte `.github/workflows/e2e.yml` (job `E2E`), que no bloquea al job `CI`.

## Cómo agregar una canción

1. Crea `content/songs/<id>.cho`. El **nombre del archivo sin extensión es el id** y la URL de la canción (`/song/<id>`). Usa minúsculas con guiones, sin tildes ni espacios, p. ej. `a-ti-me-rindo.cho`. El id no puede contener `/`, `\`, `:` ni empezar con `.`.
2. Escribe la canción: los metadatos van en directivas `{nombre: valor}` y los acordes, entre corchetes dentro de la letra, justo antes de la sílaba donde cambian.

```
{title: A Ti Me Rindo}
{artist: Hillsong United}
{key: Dm}
{tempo: 68}
{tags: adoracion}

{comment: Verso 1}
[Dm]Ante ti postrado
Es[F]toy aquí
Te rindo mi [C]ser

{comment: Coro}
[Dm]A ti me rindo [F] [C] [A#]
```

3. Comprueba el resultado con `pnpm dev`: la canción aparece en el catálogo y en `/song/<id>` sin reiniciar el servidor. Luego ejecuta `pnpm test` y `pnpm build`. En producción, una canción nueva requiere un build nuevo (el endpoint `/api/songs/<id>` del Modo Atril se genera en el build).

**Metadatos.** Todas las canciones del repositorio traen `title`, `artist`, `key`, `tempo` y `tags`; `capo` es opcional.

| Directiva | Uso |
| --- | --- |
| `{title: …}` (o `{t: …}`) | Título. Si falta, se muestra el id. |
| `{artist: …}` (o `{a: …}`) | Artista. |
| `{key: …}` | Tono original (`Dm`, `G`, `F#m`…). Es la base de la transposición. |
| `{tempo: …}` | BPM (número). |
| `{capo: …}` | Traste del capo con el que se escribió (entero ≥ 0). |
| `{tags: a, b}` | Etiquetas separadas por comas o espacios. Las píldoras del catálogo filtran por `adoracion`, `jubilo` y `favorita`. |

**Secciones.** La convención de los `.cho` del proyecto es abrir cada sección con `{comment: Verso 1}`, `{comment: Coro}`, `{comment: Puente}`, etc. La sección termina con la siguiente directiva o con una línea en blanco. El tipo se deduce de la etiqueta (verso/estrofa, coro/estribillo, pre-coro, puente, intro/interludio/solo…). También se aceptan las directivas estándar `{start_of_verse}`/`{end_of_verse}` (`sov`/`eov`), `chorus` (`soc`/`eoc`) y `bridge` (`sob`/`eob`), con `{start_of_chorus: Coro}` o `label="…"` para la etiqueta. Las líneas que empiezan con `#` son comentarios del archivo y se ignoran.

**Tablaturas.** Entre `{start_of_tab}` y `{end_of_tab}` las líneas se guardan tal cual, con las columnas alineadas, y sin acordes en línea.

**Acordes.** Se escriben en notación americana (`C`, `Am`, `G/B`, `F#m7`, `A#`); la pantalla los muestra en americana o latina según la preferencia del usuario. Una línea solo con acordes (`[Dm] [F] [C]`) es válida (intros e interludios).

## Despliegue y revisión visual

El proyecto se despliega en [Vercel](https://vercel.com/) (framework Next.js; instala con `pnpm` según `pnpm-lock.yaml` y `packageManager`). No hace falta `vercel.json`: la configuración por defecto de Vercel basta.

- **Producción:** <https://lista-de-alabanzas.vercel.app> (rama `main`).
- **Preview por PR:** cada PR genera un *Preview Deployment* y el bot de Vercel comenta la URL en la conversación de la PR (con la forma `https://cancionero-git-<rama>-<equipo>.vercel.app`). Es el medio de revisión visual, también desde el móvil: abre esa URL en el teléfono antes de mergear cualquier cambio de interfaz.

## Reglas de la rama `main`

`main` está protegida (Settings → Branches). Estado a 2026-12-13:

- **PRs obligatorias:** no se hace push directo a `main`; los cambios entran por PR. No se exige un número mínimo de aprobaciones. La regla **no se aplica a los administradores** (*Do not allow bypassing the above settings* está desactivado): un administrador todavía podría empujar o mergear saltándose los checks.
- **Checks obligatorios**, con estos nombres exactos:

  | Check | Qué es |
  | --- | --- |
  | `CI` | Job `CI` del workflow `.github/workflows/ci.yml` (GitHub Actions): `pnpm typecheck`, `pnpm test` y `pnpm build`. |
  | `CodeRabbit` | Check de la app CodeRabbit (review automática de la PR). |

- **No obligatorios:** `E2E` (workflow `.github/workflows/e2e.yml`, pruebas de humo) y `Vercel` (despliegue del preview). Informan, pero no bloquean el merge.
- Sin force-push ni borrado de `main`.

Los checks obligatorios se identifican **por nombre**: si renombras el job `CI` o su workflow, la protección deja de reconocerlo y hay que actualizarla. Mantén también el nombre `E2E` si algún día se vuelve obligatorio.

## Auto-merge opt-in (`automerge`)

Para PRs de riesgo bajo (datos, lógica pura con pruebas, documentación) se puede dejar el merge programado en vez de esperar a pulsarlo a mano. Es **opt-in y lo decide una persona**:

1. **Una sola vez (administrador):** *Settings → General → Pull Requests → Allow auto-merge*, y crear la etiqueta `automerge`.
2. **En cada PR:** la persona añade la etiqueta `automerge`. Nadie más debe ponerla: las sesiones de agentes no la añaden, no activan el auto-merge ni mergean ni aprueban (ver `AGENTS.md`).
3. El workflow `.github/workflows/automerge.yml` (job `Auto-merge`) activa el auto-merge de GitHub (`gh pr merge --auto --merge`) **solo si** la PR tiene la etiqueta, no es borrador y su sección *Riesgo* tiene marcado **Bajo** y no **Medio** ni **Alto** (`.github/scripts/automerge-risk.sh`, con pruebas en `lib/automerge-risk.test.ts`). Si falta algo de eso, o se quita la etiqueta, lo desactiva. Se reevalúa en cada push, al editar la descripción y al cambiar etiquetas o el estado de borrador.
4. GitHub hace el merge cuando los **checks obligatorios** de la protección de `main` (`CI` y `CodeRabbit`) pasan sobre el HEAD; si llega un push nuevo, vuelve a esperarlos. El workflow no los comprueba ni los sustituye.

Limitaciones a tener en cuenta:

- Las sesiones de agentes actúan con la cuenta de la persona, así que GitHub **no puede distinguir quién puso la etiqueta**: «solo la pone el humano» es una regla de proceso, no un control técnico.
- Mientras CodeRabbit termine en `neutral` (límite de su plan de prueba), el check `CodeRabbit` cuenta como superado sin haber revisado nada: el auto-merge solo estaría condicionado por `CI`.
- Un merge hecho por el auto-merge con el token de Actions puede no disparar los workflows de `push` a `main` (limitación conocida de GitHub); la PR ya pasó `CI` sobre su HEAD.
- Se omiten las PRs de forks y las que no son de riesgo bajo.

## Datos del usuario

Las preferencias de lectura, los setlists, las canciones recientes y el tema se guardan en `localStorage` con el prefijo `cancionero_` (`lib/keys.ts`). En Ajustes se pueden exportar e importar como copia de seguridad. Nada se envía a un servidor.

## Migración

El plan y las reglas de trabajo están en [`checklist.md`](./checklist.md). Las instrucciones para agentes están en [`AGENTS.md`](./AGENTS.md).
