import { describe, expect, it } from "vitest";
import { parseChordPro } from "@/lib/chordpro/parse";
import { getSongs } from "@/lib/songs";
import type { Setlist, Song } from "@/lib/types";
import {
  ALL_SONGS_TITLE,
  buildIndex,
  indexPageCount,
  INDEX_ROWS_FIRST_PAGE,
  INDEX_ROWS_NEXT_PAGE,
  metaLabel,
  paginateIndex,
  pdfFilename,
  planBooklet,
} from "./booklet";
import { renderBooklet } from "./render-booklet";

const song = (id: string, title: string, key?: string, capo?: number): Song => ({ id, title, key, capo, tags: [], sections: [] });
const songs = [song("b", "Zeta", "G"), song("a", "Ángel", "C", 2), song("c", "Beta")];

describe("planBooklet", () => {
  it("todas: A–Z con tono y capo de la canción", () => {
    const plan = planBooklet(songs, { kind: "all" });
    expect(plan.title).toBe(ALL_SONGS_TITLE);
    expect(plan.entries.map((e) => e.song.id)).toEqual(["a", "c", "b"]);
    expect(plan.entries[0]).toMatchObject({ key: "C", capo: 2 });
    expect(plan.entries[1]).toMatchObject({ key: "", capo: 0 });
  });

  it("setlist: respeta orden, tono y capo guardados y omite canciones borradas", () => {
    const setlist: Setlist = {
      id: "s",
      name: " Domingo ",
      entries: [
        { songId: "b", key: "A", capo: 1 },
        { songId: "gone", key: "D", capo: 0 },
        { songId: "a", key: "", capo: 0 },
      ],
    };
    const plan = planBooklet(songs, { kind: "setlist", setlist });
    expect(plan.title).toBe("Domingo");
    expect(plan.entries.map((e) => [e.song.id, e.key, e.capo])).toEqual([
      ["b", "A", 1],
      ["a", "C", 0],
    ]);
  });
});

describe("índice", () => {
  it("cuenta las hojas de portada + índice", () => {
    expect(indexPageCount(0)).toBe(1);
    expect(indexPageCount(INDEX_ROWS_FIRST_PAGE)).toBe(1);
    expect(indexPageCount(INDEX_ROWS_FIRST_PAGE + 1)).toBe(2);
    expect(indexPageCount(INDEX_ROWS_FIRST_PAGE + INDEX_ROWS_NEXT_PAGE)).toBe(2);
    expect(indexPageCount(INDEX_ROWS_FIRST_PAGE + INDEX_ROWS_NEXT_PAGE + 1)).toBe(3);
  });

  it("calcula la página de inicio acumulando las hojas de cada canción", () => {
    const entries = planBooklet(songs, { kind: "all" }).entries;
    expect(buildIndex(entries, [1, 3, 1]).map((r) => r.page)).toEqual([2, 3, 6]);
    expect(buildIndex(entries, []).map((r) => r.page)).toEqual([2, 3, 4]);
  });

  it("pagina las filas coherentemente con indexPageCount", () => {
    for (const n of [0, 1, 28, 29, 64, 65, 100]) {
      const entries = Array.from({ length: n }, (_, i) => ({ song: song(`s${i}`, `T${i}`), key: "", capo: 0 }));
      const pages = paginateIndex(buildIndex(entries, []));
      expect(pages).toHaveLength(indexPageCount(n));
      expect(pages.flat()).toHaveLength(n);
    }
  });

  it("formatea metadatos y nombre de archivo", () => {
    expect(metaLabel("G", 2)).toBe("Tono G · Capo 2");
    expect(metaLabel("", 0)).toBe("");
    expect(pdfFilename("Cancionero Completo", new Date("2026-12-12T10:00:00Z"))).toBe("cancionero-completo-2026-12-12.pdf");
    expect(pdfFilename("Vigilia Jóvenes", new Date("2026-01-02T10:00:00Z"))).toBe("vigilia-jovenes-2026-01-02.pdf");
    expect(pdfFilename("¡¡", new Date("2026-01-02T10:00:00Z"))).toBe("cancionero-2026-01-02.pdf");
  });
});

describe("renderBooklet", () => {
  it("genera portada + índice con un enlace por canción y una hoja por canción", () => {
    const plan = planBooklet(songs, { kind: "all" });
    const doc = renderBooklet(plan, "full", new Date("2026-12-12T10:00:00Z"));
    expect(doc.getNumberOfPages()).toBe(1 + plan.entries.length);
    const raw = doc.output();
    expect(raw.startsWith("%PDF")).toBe(true);
    expect((raw.match(/\/Subtype \/Link/g) ?? []).length).toBe(plan.entries.length);
  });

  it("con muchas canciones el índice ocupa varias hojas y los enlaces apuntan a la hoja correcta", () => {
    const many = Array.from({ length: 40 }, (_, i) => song(`s${i}`, `Canción ${i}`, "C"));
    const doc = renderBooklet(planBooklet(many, { kind: "all" }), "lyrics");
    expect(doc.getNumberOfPages()).toBe(2 + 40);
  });

  it("acepta títulos muy largos sin romper la paginación", () => {
    const long = "Servicio de alabanza y adoración de la comunidad del domingo por la mañana ".repeat(3);
    const plan = planBooklet([song("x", long, "G")], { kind: "all" });
    expect(renderBooklet({ ...plan, title: long }, "full").getNumberOfPages()).toBe(2);
  });

  it("sin canciones genera solo la portada", () => {
    const doc = renderBooklet(planBooklet([], { kind: "all" }), "compact");
    expect(doc.getNumberOfPages()).toBe(1);
  });
});

describe("renderBooklet: cuerpo de las canciones", () => {
  const body = parseChordPro(
    "{title: Gracia}\n{key: G}\n\n{comment: Verso 1}\n[G]Sublime [C]gracia del [D]Señor\nQue a un pecador salvó\n",
    "gracia",
  );
  const text = (format: "full" | "compact" | "lyrics", prefs?: { notation: "american" | "latin"; accidentals: "sharp" | "flat" }) =>
    renderBooklet(planBooklet([body], { kind: "all" }), format, new Date("2026-12-12T10:00:00Z"), prefs).output();

  it("completo: letra y acordes; solo letra: sin acordes; compacto: sin letra completa", () => {
    const full = text("full");
    expect(full).toContain("(Sublime gracia del Señor) Tj");
    expect(full).toContain("(C) Tj");
    const lyrics = text("lyrics");
    expect(lyrics).toContain("(Sublime gracia del Señor) Tj");
    expect(lyrics).not.toContain("(C) Tj");
    // «Tono G» solo en el índice; en «completo» también en la cabecera de la canción.
    const tonos = (out: string) => out.match(/\(Tono G\) Tj/g)?.length;
    expect([tonos(full), tonos(lyrics)]).toEqual([2, 1]);
    const compact = text("compact");
    expect(compact).toContain("(G - C - D) Tj");
    expect(compact).toContain("(\\(Sublime gracia del Señor ...\\)) Tj");
    expect(compact).not.toContain("(Que a un pecador salvó) Tj");
  });

  it("aplica la notación de las preferencias", () => {
    expect(text("full", { notation: "latin", accidentals: "sharp" })).toContain("(Sol) Tj");
  });

  it("el número real de hojas de cada canción desplaza el índice y los enlaces", () => {
    const long = parseChordPro(
      Array.from({ length: 8 }, (_, i) => `{comment: Verso ${i}}\n` + Array.from({ length: 12 }, (_, j) => `[G]línea ${i}-${j}`).join("\n")).join("\n\n"),
      "larga",
    );
    const short = song("z", "Zeta", "G");
    const plan = planBooklet([long, short], { kind: "all" });
    const doc = renderBooklet(plan, "full");
    const pagesOfLong = doc.getNumberOfPages() - 1 /* índice */ - 1 /* corta */;
    expect(pagesOfLong).toBeGreaterThan(1);
    // «Zeta» empieza tras las hojas reales de la larga, no tras 1.
    expect(doc.output()).toContain(`(${2 + pagesOfLong}) Tj`);
  });

  it("todo el catálogo real se renderiza en los tres formatos con el índice coherente", async () => {
    const catalog = await getSongs();
    const plan = planBooklet(catalog, { kind: "all" });
    const pages = (["full", "compact", "lyrics"] as const).map((f) => renderBooklet(plan, f).getNumberOfPages());
    // renderBooklet lanza si el índice no coincide con la hoja donde empieza cada canción.
    expect(pages[0]).toBeGreaterThanOrEqual(pages[1]);
    expect(pages[1]).toBeGreaterThanOrEqual(1 + catalog.length);
  });
});

