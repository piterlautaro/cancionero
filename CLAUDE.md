@AGENTS.md

## Validación

Antes de abrir o actualizar una PR, ejecuta y reporta el resultado real:

```
pnpm install --frozen-lockfile && npx tsc --noEmit && pnpm test && pnpm build
```

Nunca saltes ni desactives tests para poner el CI en verde.
