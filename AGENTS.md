# Instrucciones para agentes

## Flujo de ramas

- Nunca trabajes una feature sobre la rama actual ni apilada sobre otra rama de feature.
- Cada feature se desarrolla en una rama nueva creada a partir de `main` actualizado (`git checkout main && git pull && git checkout -b feat/<nombre>`).
- Las PRs se abren contra `main`.
- Cada PR debe salir de una sesión de Claude limpia (contexto nuevo, sin arrastrar trabajo de otra PR).

## Gestor de paquetes

- Usa `pnpm` (no npm ni yarn): `pnpm install`, `pnpm dev`, `pnpm build`. El lockfile es `pnpm-lock.yaml`.

## Checklist de migración (`checklist.md`)

- Siempre toma el primer ítem sin check (`- [ ]`) del `checklist.md`, respetando el orden y sus dependencias.
- Marca el ítem con check (`- [x]`) solo después de mergear su PR a `main`, en una rama nueva desde `main` actualizado (ver Flujo de ramas).

## Review de CodeRabbit

- Después de abrir una PR y después de **cada push** a ella, espera a que CodeRabbit termine la review del HEAD actual antes de mergear. No mergees mientras el check `CodeRabbit` esté en curso (`gh pr checks <n>` o `gh pr view <n> --json statusCheckRollup`). El check puede tardar en aparecer tras un push: la review solo cuenta si cubre el HEAD, es decir, si el `coveredCommitId` del resumen de CodeRabbit (comentario de la PR) coincide con el `headRefOid` de la PR (`gh pr view <n> --json headRefOid`), no con tu `git rev-parse HEAD` local, que puede estar desactualizado si otro actor hizo push.
- Lee sus comentarios (`gh pr view <n> --comments` y `gh api --paginate repos/{owner}/{repo}/pulls/<n>/comments`). Aplica los cambios que correspondan con commits en la misma rama, o responde por qué no se aplican.
- Solo mergea a `main` cuando la review del HEAD actual terminó y sus comentarios quedaron atendidos. Si atender un comentario implica un push nuevo, repite el ciclo. Mergea siempre con `gh pr merge <n> --merge --match-head-commit <headRefOid>`, para que el merge falle si la rama recibió otro push después de tu comprobación.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
