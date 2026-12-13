import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseLine, parseChordPro } from "@/lib/chordpro/parse";
import { ChordSheet, CompactChordMap, SongView, SongViewBar, SongHeaderBar, segmentLine } from "./index";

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

describe("CompactChordMap", () => {
  const song = parseChordPro(
    "{start_of_verse: Verso 1}\n[C]Sublime gracia del [G]Señor\n[Am]que a un [F]infeliz salvó\n{end_of_verse}\n{start_of_chorus}\n[C]Aleluya\n[G]Aleluya\n{end_of_chorus}\n{start_of_tab}\ne|--0--|\n{end_of_tab}",
    "t",
  );
  const render = (props: Record<string, unknown> = {}) =>
    renderToStaticMarkup(createElement(CompactChordMap, { song, ...props }));

  it("muestra referencia y progresión por sección, sin la letra completa", () => {
    const html = render();
    expect(html).toContain("(Sublime gracia del Señor ...)");
    expect(html).not.toContain("infeliz salvó");
    expect(html).toContain("(Tablatura)");
    expect(html).not.toContain("e|--0--|");
    expect(html.match(/data-chord="C"/g)).toHaveLength(2);
  });

  it("agrupa líneas de un solo acorde en una progresión", () => {
    const html = render();
    const chorus = html.slice(html.indexOf("Coro"));
    expect(chorus.match(/<p /g)).toHaveLength(1);
  });

  it("transpone, cambia de notación y conserva data-chord original", () => {
    const html = render({ semitones: 2, notation: "latin" });
    expect(html).toMatch(/data-chord="C"[^>]*>Re</);
    expect(html).toMatch(/data-chord="G"[^>]*>La</);
  });
});

describe("SongViewBar", () => {
  const props = {
    semitones: 2,
    capo: 3,
    view: "full" as const,
    showChords: true,
    fontSizeId: "md",
    keyLabel: "A",
    recommendedCapos: [3],
    onStepSemitones: () => {},
    onCapoChange: () => {},
    onViewChange: () => {},
    onToggleChords: () => {},
    onStepFont: () => {},
  };
  const render = (over: Record<string, unknown> = {}) =>
    renderToStaticMarkup(createElement(SongViewBar, { ...props, ...over }));

  it("muestra tono transpuesto, capo con recomendados y controles accesibles", () => {
    const html = render();
    expect(html).toContain('role="toolbar"');
    expect(html).toContain("A (+2)");
    expect(html).toContain('<option value="3" selected="">Capo 3 ★</option>');
    expect(html).toContain('aria-label="Subir un semitono"');
    expect(html).toMatch(/aria-pressed="true"[^>]*>Acordes/);
  });

  it("ofrece el capo de la canción aunque pase del máximo y se sitúa sobre la navegación móvil", () => {
    const html = render({ capo: 8 });
    expect(html).toContain('<option value="8" selected="">Capo 8</option>');
    expect(html).toContain("bottom-20 md:bottom-3");
  });

  it("mantiene la opción del capo de la canción aunque el seleccionado sea menor", () => {
    const html = render({ capo: 7, maxCapo: 8 });
    expect(html).toContain('<option value="8">Capo 8</option>');
  });

  it("no enumera los trastes hasta un capo enorme de la canción", () => {
    const html = render({ capo: 4294967295, maxCapo: 4294967295 });
    expect(html.match(/<option/g)).toHaveLength(9);
    expect(html).toContain('<option value="4294967295" selected="">Capo 4294967295</option>');
  });

  it("deshabilita los extremos y los acordes en vista compacta", () => {
    expect(render({ semitones: 11 })).toMatch(/aria-label="Subir un semitono"[^>]*disabled/);
    expect(render({ fontSizeId: "sm" })).toMatch(/aria-label="Reducir tamaño de letra"[^>]*disabled/);
    expect(render({ view: "compact" })).toMatch(/aria-pressed="false"[^>]*disabled[^>]*>Acordes/);
  });
});

describe("SongView", () => {
  it("renderiza la hoja completa con la barra por defecto", () => {
    const song = parseChordPro("{title: T}\n{key: G}\n[G]Hola [C]mundo", "t");
    const html = renderToStaticMarkup(createElement(SongView, { song }));
    expect(html).toContain('data-chord="G"');
    expect(html).toContain('role="toolbar"');
    expect(html).toContain("G (0)");
  });

  it("conserva el capo de la canción aunque supere el traste 7", () => {
    const song = parseChordPro("{key: G}\n{capo: 8}\n[G]Hola", "t");
    const html = renderToStaticMarkup(createElement(SongView, { song }));
    expect(html).toContain('<option value="8" selected="">Capo 8</option>');
  });
});
