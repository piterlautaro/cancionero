import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "legacy"]);
const CODE_DIRS = ["app", "components", "lib"];
const CODE_EXT = /\.(ts|tsx|css|mjs)$/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const codeFiles = CODE_DIRS.flatMap((d) => walk(join(ROOT, d))).filter(
  (f) => CODE_EXT.test(f) && !f.endsWith("no-static-html.test.ts"),
);

function offenders(pattern: RegExp, files = codeFiles): string[] {
  return files
    .filter((f) => pattern.test(readFileSync(f, "utf8")))
    .map((f) => relative(ROOT, f));
}

describe("sin dependencias del HTML estático (F5.2)", () => {
  it("encuentra archivos de código que revisar", () => {
    expect(codeFiles.length).toBeGreaterThan(20);
  });

  it("no usa Tailwind ni otros scripts por CDN", () => {
    expect(offenders(/cdn\.tailwindcss\.com|https?:\/\/[^\s"']*\.js\b/)).toEqual([]);
  });

  it("no enlaza a páginas .html", () => {
    expect(offenders(/(?:href|src|push|replace)\s*[=(]\s*[{`'"\\]+[^`'"]*\.html\b/)).toEqual([]);
  });

  it("no importa desde legacy/", () => {
    expect(offenders(/from\s+["'][^"']*legacy[^"']*["']|require\(\s*["'][^"']*legacy/)).toEqual([]);
  });

  it("el único script en línea es el anti-parpadeo del tema", () => {
    const withScript = offenders(/<script\b|next\/script/);
    expect(withScript).toEqual(["app/layout.tsx"]);
    const layout = readFileSync(join(ROOT, "app/layout.tsx"), "utf8");
    expect(layout.match(/<script\b/g)).toHaveLength(1);
    expect(layout).toMatch(/themeScript/);
  });
});
