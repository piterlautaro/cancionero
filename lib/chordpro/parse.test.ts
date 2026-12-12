import { describe, expect, it } from "vitest";
import { parseChordPro, parseLine } from "./parse";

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
});
