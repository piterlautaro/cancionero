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

const CDN = /cdn\.tailwindcss\.com|https?:\/\/[^\s"']*\.js\b/;
// href/src/push/replace apuntando a un literal `.html`, con o sin llaves/espacios: href={ "x.html" }.
const HTML_LINK = /(?:href|src|push|replace)\s*[=(]\s*\{?\s*[`'"\\]+[^`'"]*\.html\b/;
// from "…legacy…", import "…legacy…", import("…legacy…") y require("…legacy…").
const LEGACY_IMPORT =
  /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["'`][^"'`]*legacy[^"'`]*["'`]/;
const SCRIPT_TAG = /<script\b|next\/script/;

function offenders(pattern: RegExp, files = codeFiles): string[] {
  return files
    .filter((f) => pattern.test(readFileSync(f, "utf8")))
    .map((f) => relative(ROOT, f));
}

describe("patrones de detección", () => {
  it("detecta enlaces .html en sus variantes", () => {
    for (const src of [
      '<a href="index.html">',
      "<a href='index.html'>",
      '<Link href={"/song.html"}>',
      '<Link href={ "/song.html" }>',
      "<Link href={`/song.html?id=${id}`}>",
      'router.push("/live.html")',
      'x = "<a href=\\"a.html\\">"',
    ]) {
      expect(HTML_LINK.test(src), src).toBe(true);
    }
    expect(HTML_LINK.test('<Link href="/songs/abc">')).toBe(false);
  });

  it("detecta imports desde legacy/ en todas sus formas", () => {
    for (const src of [
      'import a from "../legacy/x"',
      'import { a } from "@/legacy/x"',
      'import "../legacy/page.js";',
      'const m = await import("../legacy/page.js")',
      'const m = require("../legacy/x")',
    ]) {
      expect(LEGACY_IMPORT.test(src), src).toBe(true);
    }
    expect(LEGACY_IMPORT.test('import a from "@/lib/live"')).toBe(false);
  });
});

describe("sin dependencias del HTML estático (F5.2)", () => {
  it("encuentra archivos de código que revisar", () => {
    expect(codeFiles.length).toBeGreaterThan(20);
  });

  it("no usa Tailwind ni otros scripts por CDN", () => {
    expect(offenders(CDN)).toEqual([]);
  });

  it("no enlaza a páginas .html", () => {
    expect(offenders(HTML_LINK)).toEqual([]);
  });

  it("no importa desde legacy/", () => {
    expect(offenders(LEGACY_IMPORT)).toEqual([]);
  });

  it("el único script es el anti-parpadeo del tema, sin src", () => {
    expect(offenders(SCRIPT_TAG)).toEqual(["app/layout.tsx"]);
    const layout = readFileSync(join(ROOT, "app/layout.tsx"), "utf8");
    const tags = layout.match(/<script\b[^>]*>/g) ?? [];
    expect(tags).toHaveLength(1);
    expect(tags[0] ?? "").not.toMatch(/\bsrc\s*=/);
    expect((tags[0] ?? "").replace(/\s+/g, " ")).toBe(
      "<script dangerouslySetInnerHTML={{ __html: themeScript }} />",
    );
  });
});
