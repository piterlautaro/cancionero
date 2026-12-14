import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseLine, parseChordPro } from "@/lib/chordpro/parse";
import { ChordPopover, chordPopoverModel, ChordSheet, CompactChordMap, SongView, SongViewBar, SongHeaderBar, segmentLine, useSongViewState, useRecommendedCapos } from "./index";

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

  it("indica el tono transpuesto (con el original) y el capo", () => {
    const html = renderToStaticMarkup(
      createElement(SongHeaderBar, {
        song: { title: "T", artist: "Ana", key: "G", tempo: 72 },
        keyLabel: "A",
        semitones: 2,
        capo: 2,
      }),
    );
    expect(html).toContain("Ana · Tono A (original G, +2) · Capo en el traste 2 · 72 BPM");
  });

  it("sin transposición solo añade el capo", () => {
    const html = renderToStaticMarkup(
      createElement(SongHeaderBar, { song: { title: "T", key: "G" }, keyLabel: "G", capo: 3 }),
    );
    expect(html).toContain("Tono G · Capo en el traste 3");
    expect(html).not.toContain("original");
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

  it("cada acorde es un objetivo táctil de al menos 24px (WCAG 2.5.8)", () => {
    const buttons = render().match(/<button[^>]*data-chord[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) expect(b).toMatch(/min-h-6[^"]*min-w-6|min-w-6[^"]*min-h-6/);
  });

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

  it("cada acorde es un objetivo táctil de al menos 24px (WCAG 2.5.8)", () => {
    const buttons = render().match(/<button[^>]*data-chord[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) expect(b).toMatch(/min-h-6[^"]*min-w-6|min-w-6[^"]*min-h-6/);
  });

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

describe("SongView: la barra flotante", () => {
  it("con multimedia no mete la barra dentro de un ancestro con transform (dejaría de ser flotante)", () => {
    const song = parseChordPro("{title: T}\n{youtube: https://youtu.be/dQw4w9WgXcQ}\n[C]Hola", "t");
    const html = renderToStaticMarkup(createElement(SongView, { song }));
    expect(html).toContain('role="toolbar"');
    expect(html).not.toMatch(/translate|transform/);
  });
});

describe("SongViewBar (posición)", () => {
  const props = { semitones: 0, capo: 0, view: "full" as const, showChords: true, fontSizeId: "md",
    onSemitonesChange: () => {}, onCapoChange: () => {}, onViewChange: () => {}, onToggleChords: () => {}, onStepFont: () => {} };
  it("deja sitio a la navegación móvil por defecto y permite cambiar la distancia al borde", () => {
    expect(renderToStaticMarkup(createElement(SongViewBar, props))).toContain("bottom-20 md:bottom-3");
    const live = renderToStaticMarkup(createElement(SongViewBar, { ...props, bottomClass: "bottom-3" }));
    expect(live).toContain("bottom-3");
    expect(live).not.toContain("bottom-20");
  });
});

describe("SongViewBar", () => {
  const props = {
    semitones: 2,
    capo: 3,
    view: "full" as const,
    showChords: true,
    fontSizeId: "md",
    keyForSemitones: (n: number) => ["G", "G#", "A"][n] ?? null,
    recommendedCapos: [3],
    onSemitonesChange: () => {},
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
    expect(html).toContain('aria-label="Tono"');
    expect(html).toContain('<option value="2" selected="">+2 · A</option>');
    expect(html).toContain('<option value="0">0 (original) · G</option>');
    expect(html).toContain('<option value="3" selected="">Capo 3 ★</option>');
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
    const capoSelect = html.match(/<select aria-label="Capo"[\s\S]*?<\/select>/)![0];
    expect(capoSelect.match(/<option/g)).toHaveLength(9);
    expect(html).toContain('<option value="4294967295" selected="">Capo 4294967295</option>');
  });

  it("el selector de tono ofrece de -5 a +6 y añade el valor actual si queda fuera", () => {
    const values = (html: string) =>
      [...html.match(/<select aria-label="Tono"[\s\S]*?<\/select>/)![0].matchAll(/<option value="(-?\d+)"/g)].map((m) => Number(m[1]));
    expect(values(render())).toEqual([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]);
    expect(values(render({ semitones: 9 }))).toContain(9);
  });

  it("deshabilita los extremos y los acordes en vista compacta", () => {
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
    expect(html).toContain('<option value="0" selected="">0 (original) · G</option>');
    expect(html).toContain("+2 · A");
    expect(html).toContain('aria-label="Agregar a un setlist: T"');
    expect(html).toContain("<h1");
  });

  it("conserva el capo de la canción aunque supere el traste 7", () => {
    const song = parseChordPro("{key: G}\n{capo: 8}\n[G]Hola", "t");
    const html = renderToStaticMarkup(createElement(SongView, { song }));
    expect(html).toContain('<option value="8" selected="">Capo 8</option>');
  });
});

describe("chordPopoverModel", () => {
  const base = { semitones: 0, capo: 0, notation: "american", accidentals: "sharp" } as const;

  it("sin transposición ni capo muestra el acorde y su forma", () => {
    const m = chordPopoverModel("Em", base);
    expect(m.name).toBe("Em");
    expect(m.spokenName).toBe("Mi Menor");
    expect(m.shapeName).toBe("Em");
    expect(m.capoLabel).toBeNull();
    expect(m.shape?.frets).toEqual([0, 2, 2, 0, 0, 0]);
  });

  it("con capo distingue el acorde real de la postura que se pisa", () => {
    // G con capo 2 se toca con la postura de F.
    const m = chordPopoverModel("G", { ...base, capo: 2 });
    expect(m.name).toBe("G");
    expect(m.shapeName).toBe("F");
    expect(m.capoLabel).toBe("Postura F (Capo 2)");
  });

  it("la postura es transposición menos capo, en la notación elegida", () => {
    const m = chordPopoverModel("C", { ...base, semitones: 4, capo: 2, notation: "latin" });
    expect(m.name).toBe("Mi");
    expect(m.shapeName).toBe("Re");
    expect(m.capoLabel).toBe("Postura Re (Capo 2)");
  });

  it("respeta las alteraciones y conserva la forma del acorde con bajo", () => {
    expect(chordPopoverModel("C", { ...base, semitones: 1, accidentals: "flat" }).name).toBe("Db");
    expect(chordPopoverModel("G", base).bassNote).toBeNull();
  });

  it("con bajo rotula el diagrama con el acorde sin bajo y expone el bajo", () => {
    const m = chordPopoverModel("G/B", base);
    expect(m.shapeName).toBe("G/B");
    expect(m.diagramName).toBe("G");
    expect(m.bassNote).toBe("B");
    expect(m.shape).toEqual(chordPopoverModel("G", base).shape);
    const latin = chordPopoverModel("G/B", { ...base, notation: "latin" });
    expect(latin.diagramName).toBe("Sol");
    expect(latin.bassNote).toBe("Si");
  });

  it("devuelve shape null si no hay datos del acorde", () => {
    expect(chordPopoverModel("Gsus9", base).shape).toBeNull();
  });
});

describe("ChordPopover", () => {
  it("no renderiza nada sin acorde seleccionado", () => {
    expect(renderToStaticMarkup(createElement(ChordPopover, { chord: null, onClose: () => {} }))).toBe("");
  });
});

describe("useSongViewState (estado inicial)", () => {
  const probe = (song: { capo?: number }, options?: Parameters<typeof useSongViewState>[1]) =>
    function Probe() {
      const v = useSongViewState(song, options);
      return createElement("p", null, `${v.semitones}|${v.capo}|${v.maxCapo}`);
    };
  it("por defecto empieza sin transposición y con el capo de la canción", () => {
    expect(renderToStaticMarkup(createElement(probe({ capo: 2 })))).toBe("<p>0|2|2</p>");
  });
  it("acepta una transposición inicial (acotada a ±11)", () => {
    expect(renderToStaticMarkup(createElement(probe({}, { initialSemitones: 3 })))).toBe("<p>3|0|0</p>");
    expect(renderToStaticMarkup(createElement(probe({}, { initialSemitones: 40 })))).toBe("<p>11|0|0</p>");
  });
});

describe("useRecommendedCapos", () => {
  const probe = (song: Parameters<typeof useRecommendedCapos>[0]) =>
    function Probe() {
      return createElement("p", null, JSON.stringify(useRecommendedCapos(song, 0)));
    };
  it("sin tono no recomienda ningún traste", () => {
    expect(renderToStaticMarkup(createElement(probe({ key: undefined, sections: [] })))).toBe("<p>[]</p>");
  });
});
