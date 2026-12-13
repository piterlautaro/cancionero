import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseLine, parseChordPro } from "@/lib/chordpro/parse";
import { ChordSheet, SongHeaderBar, segmentLine } from "./index";

describe("SongHeaderBar", () => {
  it("muestra título, metadatos y enlace de volver", () => {
    const html = renderToStaticMarkup(
      createElement(SongHeaderBar, { song: { title: "Señor <Bueno>", artist: "Ana", key: "G", tempo: 72 } }),
    );
    expect(html).toContain("Señor &lt;Bueno&gt;");
    expect(html).toContain("Ana · Tono G · 72 BPM");
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-label="Volver al cancionero"');
  });

  it("omite los metadatos ausentes y renderiza acciones", () => {
    const html = renderToStaticMarkup(
      createElement(SongHeaderBar, {
        song: { title: "Solo título" },
        backHref: "/setlists",
        actions: createElement("button", null, "X"),
      }),
    );
    expect(html).not.toContain("<p ");
    expect(html).toContain('href="/setlists"');
    expect(html).toContain("<button>X</button>");
  });
});

describe("segmentLine", () => {
  it("alinea cada acorde con el tramo de letra que le sigue", () => {
    const line = parseLine("Hola [C]mundo [G]cruel");
    expect(segmentLine(line)).toEqual([
      { chord: null, text: "Hola " },
      { chord: "C", text: "mundo " },
      { chord: "G", text: "cruel" },
    ]);
  });

  it("línea solo de acordes y acorde al final del texto", () => {
    expect(segmentLine(parseLine("[C] [G]"))).toEqual([
      { chord: "C", text: " " },
      { chord: "G", text: "" },
    ]);
    expect(segmentLine(parseLine("fin[Am]"))).toEqual([
      { chord: null, text: "fin" },
      { chord: "Am", text: "" },
    ]);
  });

  it("sin acordes devuelve un único segmento", () => {
    expect(segmentLine(parseLine("solo letra"))).toEqual([{ chord: null, text: "solo letra" }]);
  });
});

describe("ChordSheet", () => {
  const song = parseChordPro("{title: T}\n{start_of_verse: Verso 1}\n[C]Hola [G/B]mundo\n{end_of_verse}\n{start_of_tab}\ne|--0--|\nB|--1--|\n{end_of_tab}", "t");
  const render = (props: Record<string, unknown> = {}) =>
    renderToStaticMarkup(createElement(ChordSheet, { song, ...props }));

  it("renderiza acordes interactivos con data-chord y la letra", () => {
    const html = render();
    expect(html).toContain('data-chord="C"');
    expect(html).toContain('data-chord="G/B"');
    expect(html).toContain("Hola ");
    expect(html).toContain("mundo");
    expect(html).toContain("e|--0--|\nB|--1--|");
    expect(html.match(/<pre/g)).toHaveLength(1);
  });

  it("transpone y cambia de notación, conservando data-chord original", () => {
    const html = render({ semitones: 2, notation: "latin" });
    expect(html).toContain('data-chord="C"');
    expect(html).toMatch(/data-chord="C"[^>]*>Re</);
    expect(html).toMatch(/data-chord="G\/B"[^>]*>La\/Do#</);
  });

  it("oculta los acordes con showChords=false", () => {
    const html = render({ showChords: false });
    expect(html).not.toContain("data-chord");
    expect(html).toContain("Hola mundo");
  });

  it("escapa la letra", () => {
    const s = parseChordPro("[C]<b>hi</b>", "x");
    const html = renderToStaticMarkup(createElement(ChordSheet, { song: s }));
    expect(html).toContain("&lt;b&gt;hi");
  });
});
