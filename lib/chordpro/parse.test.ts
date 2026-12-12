import { describe, expect, it } from "vitest";
import { parseChordPro, parseLine, sectionTypeFromLabel } from "./parse";

describe("parseLine", () => {
  it("separa acordes en línea con su offset en la letra", () => {
    expect(parseLine("[C]Hola [G/B]mundo")).toEqual({
      lyrics: "Hola mundo",
      chords: [
        { chord: "C", offset: 0 },
        { chord: "G/B", offset: 5 },
      ],
    });
  });

  it("línea sin acordes", () => {
    expect(parseLine("Solo letra")).toEqual({ lyrics: "Solo letra", chords: [] });
  });

  it("acorde al final de la línea", () => {
    expect(parseLine("Amén[D]").chords).toEqual([{ chord: "D", offset: 4 }]);
  });
});

describe("parseChordPro", () => {
  it("lee metadatos", () => {
    const song = parseChordPro(
      "{title: Mi canción}\n{artist: Alguien}\n{key: G}\n{tempo: 72}\n{capo: 2}\n{tag: adoracion, favorita}\n{tag: lenta}",
      "mi-cancion",
    );
    expect(song).toMatchObject({
      id: "mi-cancion",
      title: "Mi canción",
      artist: "Alguien",
      key: "G",
      tempo: 72,
      capo: 2,
      tags: ["adoracion", "favorita", "lenta"],
    });
  });

  it("acepta alias cortos y es insensible a mayúsculas en la directiva", () => {
    const song = parseChordPro("{t: A}\n{a: B}\n{KEY: D}", "x");
    expect(song).toMatchObject({ title: "A", artist: "B", key: "D" });
  });

  it("usa el id como título si no hay directiva", () => {
    expect(parseChordPro("[C]hola", "abc").title).toBe("abc");
  });

  it("ignora tempo/capo inválidos", () => {
    const song = parseChordPro("{tempo: rápido}\n{capo: -1}", "x");
    expect(song.tempo).toBeUndefined();
    expect(song.capo).toBeUndefined();
  });

  it("parsea secciones con etiqueta y tipo", () => {
    const song = parseChordPro(
      [
        "{start_of_verse: Verso 1}",
        "[C]uno",
        "{end_of_verse}",
        "{start_of_chorus}",
        "dos",
        "",
        "tres",
        "{end_of_chorus}",
        "{sob: Puente}",
        "cuatro",
        "{eob}",
      ].join("\n"),
      "x",
    );
    expect(song.sections.map((s) => [s.type, s.label, s.lines.length])).toEqual([
      ["verse", "Verso 1", 1],
      ["chorus", undefined, 3 - 1 + 0], // la línea en blanco dentro de una sección explícita no cuenta
      ["bridge", "Puente", 1],
    ]);
  });

  it("acepta label=\"…\"", () => {
    const song = parseChordPro('{start_of_verse: label="Verso 2"}\nhola\n{end_of_verse}', "x");
    expect(song.sections[0].label).toBe("Verso 2");
  });

  it("crea secciones implícitas separadas por líneas en blanco", () => {
    const song = parseChordPro("uno\ndos\n\ntres", "x");
    expect(song.sections).toHaveLength(2);
    expect(song.sections[0].type).toBe("verse");
    expect(song.sections[0].lines.map((l) => l.lyrics)).toEqual(["uno", "dos"]);
  });

  it("ignora comentarios, BOM y CRLF", () => {
    const song = parseChordPro("﻿{title: T}\r\n# comentario\r\n[C]hola\r\n", "x");
    expect(song.title).toBe("T");
    expect(song.sections[0].lines).toEqual([{ lyrics: "hola", chords: [{ chord: "C", offset: 0 }] }]);
  });

  describe("convención {comment: …} en español", () => {
    it("abre secciones con etiqueta y deduce su tipo", () => {
      const song = parseChordPro(
        [
          "{title: T}",
          "{tags: adoracion, jubilo}",
          "{comment: Intro}",
          "[G]  [C]",
          "",
          "{comment: Verso 1}",
          "[G]uno",
          "dos",
          "{comment: Pre-Coro}",
          "tres",
          "{comment: Coro}",
          "cuatro",
          "{comment: Puente 2}",
          "cinco",
          "{comment: Final}",
          "seis",
        ].join("\n"),
        "x",
      );
      expect(song.tags).toEqual(["adoracion", "jubilo"]);
      expect(song.sections.map((s) => [s.type, s.label, s.lines.length])).toEqual([
        ["instrumental", "Intro", 1],
        ["verse", "Verso 1", 2],
        ["prechorus", "Pre-Coro", 1],
        ["chorus", "Coro", 1],
        ["bridge", "Puente 2", 1],
        ["other", "Final", 1],
      ]);
    });

    it("las líneas en blanco internas no parten la sección con etiqueta", () => {
      const song = parseChordPro("{comment: Coro}\na\n\nb\n\n{comment: Verso}\nc", "x");
      expect(song.sections.map((s) => [s.type, s.label, s.lines.map((l) => l.lyrics)])).toEqual([
        ["chorus", "Coro", ["a", "b"]],
        ["verse", "Verso", ["c"]],
      ]);
    });

    it("varias líneas en blanco seguidas no rompen la continuación", () => {
      const song = parseChordPro("{comment: Coro}\na\n\n\nb", "x");
      expect(song.sections).toHaveLength(1);
      expect(song.sections[0].label).toBe("Coro");
      expect(song.sections[0].lines.map((l) => l.lyrics)).toEqual(["a", "b"]);
    });

    it("una directiva entre líneas en blanco invalida la continuación", () => {
      const song = parseChordPro("{comment: Coro}\na\n\n{capo: 2}\nb", "x");
      expect(song.sections.map((s) => [s.label, s.lines.length])).toEqual([
        ["Coro", 1],
        [undefined, 1],
      ]);
    });

    it("sin etiqueta, una línea en blanco sigue separando secciones", () => {
      const song = parseChordPro("a\n\nb", "x");
      expect(song.sections).toHaveLength(2);
    });

    it("descarta comentarios sin contenido", () => {
      const song = parseChordPro("{comment: Solo}\n{comment: Coro}\na", "x");
      expect(song.sections.map((s) => s.label)).toEqual(["Coro"]);
    });

    it("tab: reutiliza la etiqueta del comentario, conserva blancos y no parsea acordes", () => {
      const song = parseChordPro(
        ["{comment: Tab - Intro 1}", "{start_of_tab}", "Parte 1", "E|-[1]-|", "", "Parte 2", "{end_of_tab}", "[C]hola"].join("\n"),
        "x",
      );
      expect(song.sections).toHaveLength(2);
      expect(song.sections[0].type).toBe("tab");
      expect(song.sections[0].label).toBe("Tab - Intro 1");
      expect(song.sections[0].lines.map((l) => l.lyrics)).toEqual(["Parte 1", "E|-[1]-|", "", "Parte 2"]);
      expect(song.sections[0].lines.every((l) => l.chords.length === 0)).toBe(true);
      expect(song.sections[1].lines[0].chords).toHaveLength(1);
    });
  });

  it("sectionTypeFromLabel ignora acentos y mayúsculas", () => {
    expect(sectionTypeFromLabel("PRECORO")).toBe("prechorus");
    expect(sectionTypeFromLabel("Melodía / Instrumental")).toBe("instrumental");
    expect(sectionTypeFromLabel("Estribillo")).toBe("chorus");
    expect(sectionTypeFromLabel("Rap")).toBe("other");
    expect(sectionTypeFromLabel(undefined)).toBe("verse");
  });
});
