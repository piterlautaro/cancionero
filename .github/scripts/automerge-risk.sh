#!/usr/bin/env bash
# Decide si una PR es de riesgo bajo según la sección «Riesgo» de .github/pull_request_template.md.
# Lee el cuerpo de la PR de la variable PR_BODY (datos no confiables: solo se busca texto, nunca se ejecuta).
# Sale con 0 si «Bajo» está marcado y ni «Medio» ni «Alto» lo están; con 1 en cualquier otro caso.
set -u
body="${PR_BODY:-}"

marked() { printf '%s\n' "$body" | grep -Eiq "^[[:space:]]*[-*][[:space:]]+\[x\][[:space:]]+$1\b"; }

if marked "Bajo" && ! marked "Medio" && ! marked "Alto"; then
  exit 0
fi
exit 1
