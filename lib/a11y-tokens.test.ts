import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// F5.3: combinaciones de color que axe marcó por contraste insuficiente (WCAG 1.4.3, AA).
const ROOT = process.cwd();

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.tsx$/.test(name)) out.push(full);
  }
  return out;
}

const files = ["app", "components"].flatMap((d) => walk(join(ROOT, d)));

/** Literales de `className` (o cadenas de clases) de un archivo que cumplen `test`. */
function classStrings(test: (s: string) => boolean): string[] {
  const hits: string[] = [];
  for (const f of files) {
    for (const m of readFileSync(f, "utf8").matchAll(/["'`]([^"'`\n]*\b(?:text|bg)-[^"'`\n]*)["'`]/g)) {
      if (test(m[1] ?? "")) hits.push(`${relative(ROOT, f)}: ${m[1]}`);
    }
  }
  return hits;
}

describe("contraste de colores (F5.3)", () => {
  it("revisa archivos", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it("no usa texto slate-400 sobre fondo claro con slate-500 en oscuro (2.5:1)", () => {
    expect(classStrings((s) => /\btext-slate-400 dark:text-slate-500\b/.test(s))).toEqual([]);
  });

  it("no pone texto blanco sobre fondo ámbar 400/500 (2.1:1)", () => {
    // Excepción: el logotipo del encabezado (icono sin texto, exento de contraste por ser marca).
    const logo = (h: string) => h.startsWith("components/Navbar.tsx:") && h.includes("shadow-amber-500/20");
    expect(classStrings((s) => /\bbg-amber-[45]00\b/.test(s) && /\btext-white\b/.test(s)).filter((h) => !logo(h))).toEqual([]);
  });

  it("el texto ámbar-600 sin variante oscura no se usa sobre fondo claro (3.2:1; se usa 700)", () => {
    expect(classStrings((s) => /(^|\s)text-amber-600(\s|$)/.test(s))).toEqual([]);
  });
});
