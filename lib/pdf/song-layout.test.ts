import { describe, expect, it } from "vitest";
import { parseChordPro } from "@/lib/chordpro/parse";
import type { Song } from "@/lib/types";
import type { BookletEntry } from "./booklet";
import {
  chordFormatter,
  compactReference,
  HEIGHTS,
  keyShift,
  layoutSong,
  paginateGroups,
  wrapItems,
  wrapLines,
  wrapRanges,
  type Block,
  type Group,
  type Measure,
} from "./song-layout";

// Medida falsa: 5 pt por carácter (10 pt en negrita de 20 pt), independiente de la fuente real.
const measure: Measure = (text, font) => text.length * (font.size / 2);
const w5 = (s: string) => s.length * 5;
const prefs = { notation: "american", accidentals: "sharp" } as const;

const cho = `{title: Prueba}
{artist: Autor}
{key: G}
{tempo: 70}

{comment: Intro}
[G]  [C]  [D]

{comment: Verso 1}
[G]Sublime [C]gracia del [D]Señor
Que a un pecador salvó

{comment: Coro}
[Em]Cantaré [D]su amor
`;
const song = parseChordPro(cho, "prueba");
const entry = (over: Partial<BookletEntry> = {}): BookletEntry => ({ song, key: "G", capo: 0, ...over });
const blocksOf = (groups: Group[]) => groups.flatMap((g) => g.blocks);
const kinds = (groups: Group[]) => blocksOf(groups).map((b) => b.kind);

describe("wrapRanges / wrapLines", () => {
  it("corta en espacios y no pierde texto", () => {
    const text = "uno dos tres cuatro cinco";
    const ranges = wrapRanges(text, 60, w5); // 12 caracteres
    expect(ranges.map(([s, e]) => text.slice(s, e))).toEqual(["uno dos tres", "cuatro cinco"]);
  });

  it("conserva la sangría de la primera línea y parte palabras que no caben", () => {
    expect(wrapRanges("  hola", 100, w5)).toEqual([[0, 6]]);
    const long = wrapRanges("abcdefghij", 20, w5).map(([s, e]) => "abcdefghij".slice(s, e));
    expect(long.join("")).toBe("abcdefghij");
    expect(long.every((l) => l.length <= 4)).toBe(true);
  });

  it("texto vacío da un rango vacío", () => {
    expect(wrapRanges("", 100, w5)).toEqual([[0, 0]]);
  });

  it("recorta con «...» al pasar del máximo de líneas", () => {
    const lines = wrapLines("uno dos tres cuatro cinco seis", 30, w5, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith("...")).toBe(true);
    expect(lines[1].length * 5).toBeLessThanOrEqual(30);
  });

  it("wrapItems reparte acordes en filas", () => {
    expect(wrapItems(["G", "C", "D", "Em"], " - ", 30, w5)).toEqual(["G - C", "D - Em"]);
    expect(wrapItems([], " - ", 30, w5)).toEqual([]);
  });
});

describe("acordes transpuestos", () => {
  it("sin cambio de tono ni capo respeta lo escrito", () => {
    expect(chordFormatter(entry(), { notation: "american", accidentals: "flat" })("A#m")).toBe("A#m");
  });

  it("transpone al tono del setlist con las alteraciones elegidas", () => {
    expect(keyShift(entry({ key: "A" }))).toBe(2);
    expect(chordFormatter(entry({ key: "A" }), prefs)("G/B")).toBe("A/C#");
    expect(chordFormatter(entry({ key: "A" }), { notation: "american", accidentals: "flat" })("G/B")).toBe("A/Db");
  });

  it("resta el capo (postura que se pisa) y aplica la notación latina", () => {
    expect(chordFormatter(entry({ capo: 2 }), prefs)("G")).toBe("F");
    expect(chordFormatter(entry({ key: "A", capo: 2 }), { notation: "latin", accidentals: "sharp" })("G")).toBe("Sol");
  });

  it("sin tono en la canción o en la entrada no transpone", () => {
    expect(keyShift({ song: { ...song, key: undefined }, key: "A", capo: 0 })).toBe(0);
    expect(keyShift(entry({ key: "" }))).toBe(0);
  });
});

describe("layoutSong", () => {
  it("completo: acordes alineados sobre su sílaba y título con datos técnicos", () => {
    const groups = layoutSong(entry({ capo: 0 }), "full", prefs, 400, measure);
    const title = blocksOf(groups)[0];
    expect(title).toMatchObject({ kind: "title", lines: ["Prueba"], sub: "Autor · Tono G · 70 BPM" });
    const verse = blocksOf(groups).find((b) => b.kind === "lyric" && b.text.startsWith("Sublime"));
    expect(verse).toMatchObject({ kind: "lyric", height: HEIGHTS.lyricWithChords });
    const placed = (verse as Extract<Block, { kind: "lyric" }>).chords;
    // «Sublime » mide 8 caracteres × 5,5 pt de la fuente de 11 pt.
    expect(placed.map((c) => c.text)).toEqual(["G", "C", "D"]);
    expect(placed[0].x).toBe(0);
    expect(placed[1].x).toBeCloseTo("Sublime ".length * 5.5);
    // Una línea sin acordes ocupa menos.
    expect(blocksOf(groups).find((b) => b.kind === "lyric" && b.text.startsWith("Que"))?.height).toBe(HEIGHTS.lyric);
  });

  it("los acordes pegados se separan para no solaparse", () => {
    const s = parseChordPro("[G][C][D]ab\n", "x");
    const groups = layoutSong({ song: s, key: "", capo: 0 }, "full", prefs, 400, measure);
    const line = blocksOf(groups).find((b) => b.kind === "lyric") as Extract<Block, { kind: "lyric" }>;
    const xs = line.chords.map((c) => c.x);
    expect(xs[1]).toBeGreaterThan(xs[0]);
    expect(xs[2]).toBeGreaterThan(xs[1]);
  });

  it("una línea larga se parte y cada acorde cae en su tramo", () => {
    const s = parseChordPro("[G]uno dos [C]tres cuatro [D]cinco seis\n", "x");
    const groups = layoutSong({ song: s, key: "", capo: 0 }, "full", prefs, 60, measure);
    const lines = blocksOf(groups).filter((b): b is Extract<Block, { kind: "lyric" }> => b.kind === "lyric");
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.flatMap((l) => l.chords.map((c) => c.text))).toEqual(["G", "C", "D"]);
  });

  it("las líneas solo de acordes salen como fila de acordes", () => {
    const blocks = blocksOf(layoutSong(entry(), "full", prefs, 400, measure));
    expect(blocks.find((b) => b.kind === "chords")).toMatchObject({ text: "G   C   D" });
  });

  it("transpone y usa la notación en el cuerpo y en el tono del encabezado", () => {
    const groups = layoutSong(entry({ key: "A" }), "full", { notation: "latin", accidentals: "sharp" }, 400, measure);
    const blocks = blocksOf(groups);
    expect(blocks[0]).toMatchObject({ sub: "Autor · Tono La · 70 BPM" });
    expect(blocks.find((b) => b.kind === "chords")).toMatchObject({ text: "La   Re   Mi" });
  });

  it("compacto: etiqueta con referencia de 4 palabras y progresión por línea", () => {
    const blocks = blocksOf(layoutSong(entry(), "compact", prefs, 400, measure));
    expect(blocks.find((b) => b.kind === "label" && b.text === "VERSO 1")).toMatchObject({
      hint: "(Sublime gracia del Señor ...)",
    });
    expect(blocks.find((b) => b.kind === "label" && b.text === "INTRO")).toMatchObject({ hint: "(Instrumental)" });
    const rows = blocks.filter((b) => b.kind === "chords").map((b) => (b as { text: string }).text);
    expect(rows).toEqual(["G - C - D", "G - C - D", "Em - D"]);
    expect(blocks.some((b) => b.kind === "lyric")).toBe(false);
  });

  it("compacto: las líneas de un solo acorde se agrupan en una progresión", () => {
    const s = parseChordPro("{comment: Verso}\n[Gm]uno\n[A#]dos\n[F]tres\n[C][D]cuatro\n[E]cinco\n", "x");
    const blocks = blocksOf(layoutSong({ song: s, key: "", capo: 0 }, "compact", prefs, 400, measure));
    expect(blocks.filter((b) => b.kind === "chords").map((b) => (b as { text: string }).text)).toEqual([
      "Gm - A# - F",
      "C - D",
      "E",
    ]);
  });

  it("solo letra: sin acordes, sin instrumentales y sin datos técnicos", () => {
    const blocks = blocksOf(layoutSong(entry({ capo: 2 }), "lyrics", prefs, 400, measure));
    expect(blocks[0]).toMatchObject({ kind: "title", sub: "Autor" });
    expect(blocks.some((b) => b.kind === "chords" || b.kind === "mono")).toBe(false);
    expect(blocks.filter((b) => b.kind === "label").map((b) => (b as { text: string }).text)).toEqual(["VERSO 1", "CORO"]);
    expect(blocks.filter((b) => b.kind === "lyric").every((b) => (b as { chords: unknown[] }).chords.length === 0)).toBe(true);
  });

  it("tablaturas: completas en el completo, solo etiqueta en compacto, fuera en solo letra", () => {
    const tab: Song = parseChordPro("{start_of_tab: Intro}\ne|--0--|\nB|--1--|\n{end_of_tab}\n", "t");
    const e: BookletEntry = { song: tab, key: "", capo: 0 };
    expect(kinds(layoutSong(e, "full", prefs, 400, measure))).toContain("mono");
    const compact = blocksOf(layoutSong(e, "compact", prefs, 400, measure));
    expect(compact.some((b) => b.kind === "mono")).toBe(false);
    expect(compact.find((b) => b.kind === "label")).toMatchObject({ hint: "(Tablatura)" });
    expect(kinds(layoutSong(e, "lyrics", prefs, 400, measure))).toEqual(["title"]);
  });

  it("canción sin secciones: solo el título; títulos largos se recortan a 3 líneas", () => {
    const empty: Song = { id: "e", title: "palabra ".repeat(60).trim(), tags: [], sections: [] };
    const [group] = layoutSong({ song: empty, key: "", capo: 0 }, "full", prefs, 200, measure);
    expect(group.blocks).toHaveLength(1);
    expect((group.blocks[0] as { lines: string[] }).lines).toHaveLength(3);
  });

  it("compactReference", () => {
    expect(compactReference(song.sections[1])).toBe("Sublime gracia del Señor ...");
    expect(compactReference({ type: "verse", lines: [{ lyrics: "Hola mundo", chords: [] }] })).toBe("Hola mundo");
    expect(compactReference(song.sections[0])).toBe("");
  });
});

describe("paginateGroups", () => {
  const lineBlock = (h: number): Block => ({ kind: "mono", text: "x", height: h });
  const group = (heights: number[], gapBefore = 10): Group => ({ gapBefore, blocks: heights.map(lineBlock) });
  const heightOf = (page: Group[]) => page.reduce((sum, g) => sum + g.gapBefore + g.blocks.reduce((a, b) => a + b.height, 0), 0);

  it("una hoja cuando todo cabe y sin aire arriba", () => {
    const pages = paginateGroups([group([20, 20]), group([20])], 200);
    expect(pages).toHaveLength(1);
    expect(pages[0].map((g) => g.gapBefore)).toEqual([0, 10]);
  });

  it("una sección que cabe en una hoja no se parte: pasa entera a la siguiente", () => {
    const pages = paginateGroups([group([60]), group([60, 60])], 150);
    expect(pages.map((p) => p.map((g) => g.blocks.length))).toEqual([[1], [2]]);
    expect(pages[1][0].gapBefore).toBe(0);
  });

  it("una sección más larga que una hoja se corta entre bloques sin pasarse de la hoja", () => {
    const pages = paginateGroups([group(Array(10).fill(30))], 100);
    expect(pages.length).toBe(4);
    expect(pages.flat().flatMap((g) => g.blocks)).toHaveLength(10);
    for (const p of pages) expect(heightOf(p)).toBeLessThanOrEqual(100);
  });

  it("una etiqueta no queda sola al final de una hoja", () => {
    const label: Block = { kind: "label", text: "CORO", height: 22 };
    const g: Group = { gapBefore: 0, blocks: [lineBlock(50), label, ...Array(6).fill(0).map(() => lineBlock(30))] };
    const pages = paginateGroups([g], 100);
    const last = pages[0].at(-1)!.blocks.at(-1)!;
    expect(last.kind).not.toBe("label");
    expect(pages[1][0].blocks[0].kind).toBe("label");
  });

  it("un bloque más alto que la hoja no entra en bucle", () => {
    expect(paginateGroups([group([500])], 100)).toHaveLength(1);
  });
});
