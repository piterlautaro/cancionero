import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { filterSongs } from "@/lib/catalog";
import { parseChordPro } from "@/lib/chordpro/parse";
import { CatalogList } from "./CatalogList";
import { CATEGORY_PILLS, KEY_PILLS, isFiltered } from "./pills";

describe("pills del catálogo", () => {
  it("la primera es «Todas» y los valores no se repiten", () => {
    const values = [...CATEGORY_PILLS, ...KEY_PILLS].map((p) => p.value);
    expect(CATEGORY_PILLS[0].value).toBe("all");
    expect(new Set(values).size).toBe(values.length);
  });

  it("cada píldora de tono filtra por ese tono", () => {
    const songs = ["C", "D", "G", "Em"].map((k) => parseChordPro(`{title: T${k}}\n{key: ${k}}\nx`, k));
    for (const pill of KEY_PILLS) {
      const result = filterSongs(songs, { pill: pill.value });
      expect(result.map((s) => s.id)).toEqual([pill.value.slice(4)]);
    }
  });
});

describe("isFiltered", () => {
  it("detecta texto o píldora activos", () => {
    expect(isFiltered("", "all")).toBe(false);
    expect(isFiltered("   ", "all")).toBe(false);
    expect(isFiltered("a", "all")).toBe(true);
    expect(isFiltered("", "jubilo")).toBe(true);
  });
});

describe("CatalogList (SSR)", () => {
  const songs = ["Océanos", "Abba", "zeta", "123 Canción"].map((t) => parseChordPro(`{title: ${t}}\nx`, t));
  const html = renderToString(createElement(CatalogList, { songs }));

  it("agrupa A–Z con # al final", () => {
    const letters = [...html.matchAll(/id="letter-([^"]+)"/g)].map((m) => m[1]);
    expect(letters).toEqual(["A", "O", "Z", "num"]);
  });

  it("muestra el botón + solo con onAdd", () => {
    expect(html).not.toContain("Agregar a un setlist");
    const withAdd = renderToString(createElement(CatalogList, { songs, onAdd: () => {} }));
    expect(withAdd).toContain("Agregar a un setlist: Abba");
  });

  it("no renderiza nada sin canciones", () => {
    expect(renderToString(createElement(CatalogList, { songs: [] }))).toBe("");
  });
});

describe("filterSongs con tonos transpuestos", () => {
  const list = [
    parseChordPro("{title: A}\n{key: G}\nx", "a"),
    parseChordPro("{title: B}\n{key: C}\nx", "b"),
  ];
  it("la píldora de tono y la búsqueda usan el tono transpuesto, no el original", () => {
    const keys = { a: "C" }; // G subida a C
    expect(filterSongs(list, { pill: "key:C", keys }).map((s) => s.id)).toEqual(["a", "b"]);
    expect(filterSongs(list, { pill: "key:G", keys })).toEqual([]);
    expect(filterSongs(list, { query: "g", keys })).toEqual([]);
    expect(filterSongs(list, { pill: "key:G" }).map((s) => s.id)).toEqual(["a"]);
  });
});
