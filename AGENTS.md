# Instrucciones para agentes

## Flujo de ramas

- Nunca trabajes una feature sobre la rama actual ni apilada sobre otra rama de feature.
- Cada feature se desarrolla en una rama nueva creada a partir de `main` actualizado (`git checkout main && git pull && git checkout -b feat/<nombre>`).
- Las PRs se abren contra `main`.

## Gestor de paquetes

- Usa `pnpm` (no npm ni yarn): `pnpm install`, `pnpm dev`, `pnpm build`. El lockfile es `pnpm-lock.yaml`.
