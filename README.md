# Cancionero

Cancionero de alabanzas: catálogo de canciones en formato ChordPro con transposición, capo, notación americana/latina, setlists y modo atril. Migración de las páginas estáticas de `legacy/` a Next.js (App Router, TypeScript, Tailwind v4).

## Comandos

Requiere Node 22 (`.nvmrc`) y pnpm.

```
pnpm install
pnpm dev         # servidor de desarrollo
pnpm build       # build de producción
pnpm test        # pruebas (Vitest)
pnpm typecheck   # TypeScript sin emitir
```

## Estructura

- `app/`: rutas (App Router).
- `components/`: componentes React.
- `lib/`: lógica pura, storage y stores, con sus pruebas.
- `content/songs/*.cho`: canciones en ChordPro.
- `data/`: datos estáticos (formas de acordes).
- `legacy/`: referencia visual y funcional (HTML estático); no se modifica.

## Migración

El plan y las reglas están en [`checklist.md`](./checklist.md). Las instrucciones para agentes están en [`AGENTS.md`](./AGENTS.md).
