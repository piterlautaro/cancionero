import { describe, expect, it } from "vitest";
import { filterSongs } from "@/lib/catalog";
import { parseChordPro } from "@/lib/chordpro/parse";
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
