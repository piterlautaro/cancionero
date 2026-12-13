import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Script de `.github/scripts/automerge-risk.sh`: solo las PRs con «Bajo» marcado (y ni «Medio» ni «Alto») pasan.
const risk = (body: string | undefined) =>
  spawnSync("bash", [".github/scripts/automerge-risk.sh"], {
    env: { ...process.env, ...(body === undefined ? {} : { PR_BODY: body }) },
  }).status;

const section = (low: string, mid: string, high: string) => `## Riesgo

- [${low}] Bajo: documentación, pruebas o cambios aislados.
- [${mid}] Medio: cambia el comportamiento de una pantalla.
- [${high}] Alto: toca datos persistidos.
`;

describe("automerge-risk.sh", () => {
  it("acepta solo «Bajo» marcado", () => {
    expect(risk(section("x", " ", " "))).toBe(0);
    expect(risk(section("X", " ", " "))).toBe(0);
  });

  it("rechaza «Medio» o «Alto», solos o junto a «Bajo»", () => {
    expect(risk(section(" ", "x", " "))).toBe(1);
    expect(risk(section(" ", " ", "x"))).toBe(1);
    expect(risk(section("x", "x", " "))).toBe(1);
    expect(risk(section("x", " ", "x"))).toBe(1);
  });

  it("rechaza si no hay ninguno marcado, el cuerpo está vacío o no existe", () => {
    expect(risk(section(" ", " ", " "))).toBe(1);
    expect(risk("")).toBe(1);
    expect(risk(undefined)).toBe(1);
  });

  it("no se deja engañar por texto que solo menciona «Bajo»", () => {
    expect(risk("Riesgo: [x] Bajo")).toBe(1); // sin viñeta de lista
    expect(risk("Dije que es riesgo Bajo\n- [ ] Bajo: x")).toBe(1);
    expect(risk("- [x] Bajísimo: no es la opción")).toBe(1);
  });

  it("acepta la viñeta con asterisco y sangría", () => {
    expect(risk("  * [x] Bajo: x")).toBe(0);
  });

  it("trata el cuerpo como dato: no ejecuta nada", () => {
    expect(risk("- [x] Bajo $(touch /tmp/pwned-automerge) `touch /tmp/pwned-automerge`")).toBe(0);
  });
});
