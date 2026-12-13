## Ítem del checklist

<!-- Ítem de `checklist.md` que implementa esta PR (p. ej. «F5.4 README»). Solo ese ítem debe quedar marcado `- [x]`. -->

## Resumen

<!-- Qué cambia y por qué, en pocas líneas. -->

## Validación

<!-- Pega el resultado real, no una afirmación general. Nunca se saltan ni se desactivan tests para poner el CI en verde. -->

`pnpm install --frozen-lockfile && npx tsc --noEmit && pnpm test && pnpm build`

- `tsc`:
- Tests:
- Build:

## Preview

<!-- URL del Preview Deployment de Vercel (la comenta el bot en esta PR). Si el despliegue no está disponible, di por qué. -->

## Riesgo

<!-- Marca uno y justifícalo en una línea. -->

- [ ] Bajo: documentación, pruebas o cambios aislados sin efecto en el comportamiento.
- [ ] Medio: cambia el comportamiento de una pantalla o de `lib/` con pruebas que lo cubren.
- [ ] Alto: toca datos persistidos (`localStorage`, copia de seguridad), rutas o el esquema de las canciones.

## Capturas

<!-- Solo si hay cambios de interfaz: antes y después, en móvil y escritorio. Si no hay UI, escribe «No aplica». -->
