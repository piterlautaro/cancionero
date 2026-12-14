import { describe, expect, it } from "vitest";
import { filterSongSummaries, filterSongs, groupByLetter, normalize, songLetter } from "./catalog";
import { parseChordPro } from "./chordpro/parse";
import type { Song } from "./types";

const song = (id: string, text: string): Song => parseChordPro(text, id);

const songs = [
  song("a", "{title: Él es Rey}\n{artist: Ana}\n{key: G}\n{tag: jubilo}\n{tag: favorita}\nAleluya al Señor"),
  song("b", "{title: Cuan Grande}\n{artist: Himno}\n{key: C}\n{tag: adoracion}\nCielos y estrellas"),
  song("c", "{title: Ángel}\n{artist: Beto}\n{key: Em}\n{tag: adoracion}\n{tag: favorita}\nGloria"),
  song("d", "{title: 100 Años}\n{key: D}\nHola"),
];

const ids = (list: Song[]) => list.map((s) => s.id);
/** Favoritas del usuario (no el tag `favorita` del `.cho`, que ya no cuenta). */
const favorites = new Set(["a", "c"]);

describe("normalize", () => {
  it("quita tildes y pasa a minúsculas", () => {
    expect(normalize("  ÁÉÍÓÚ Ñandú ")).toBe("aeiou nandu");
  });
});

describe("filterSongs", () => {
  it("sin filtros devuelve todo", () => {
    expect(filterSongs(songs)).toHaveLength(4);
  });

  it("busca por título, artista y letra ignorando tildes", () => {
    expect(ids(filterSongs(songs, { query: "el es" }))).toEqual(["a"]);
    expect(ids(filterSongs(songs, { query: "himno" }))).toEqual(["b"]);
    expect(ids(filterSongs(songs, { query: "senor" }))).toEqual(["a"]);
    expect(ids(filterSongs(songs, { query: "angel" }))).toEqual(["c"]);
  });

  it("busca por tono solo con coincidencia exacta", () => {
    expect(ids(filterSongs(songs, { query: "em" }))).toEqual(["c"]);
    // "d" solo coincide como tono exacto de la canción d (no como subcadena de otros campos de "d").
    expect(ids(filterSongs(songs, { query: "d" }))).toContain("d");
  });

  it("aplica píldoras", () => {
    expect(ids(filterSongs(songs, { pill: "favoritas", favorites }))).toEqual(["a", "c"]);
    expect(ids(filterSongs(songs, { pill: "adoracion" }))).toEqual(["b", "c"]);
    expect(ids(filterSongs(songs, { pill: "jubilo" }))).toEqual(["a"]);
    expect(ids(filterSongs(songs, { pill: "key:Em" }))).toEqual(["c"]);
    expect(ids(filterSongs(songs, { pill: "key:D" }))).toEqual(["d"]);
  });

  it("combina texto y píldora", () => {
    expect(ids(filterSongs(songs, { query: "gloria", pill: "favoritas", favorites }))).toEqual(["c"]);
    expect(filterSongs(songs, { query: "gloria", pill: "jubilo" })).toEqual([]);
  });
});

describe("filterSongs: píldora «Favoritas»", () => {
  it("sin favoritas no muestra nada, aunque el `.cho` traiga el tag `favorita`", () => {
    expect(filterSongs(songs, { pill: "favoritas" })).toEqual([]);
    expect(filterSongs(songs, { pill: "favoritas", favorites: new Set() })).toEqual([]);
  });

  it("solo cuentan los ids marcados, también los de canciones sin el tag", () => {
    expect(ids(filterSongs(songs, { pill: "favoritas", favorites: new Set(["b", "d", "inexistente"]) }))).toEqual(["b", "d"]);
  });

  it("el tag `favorita` ya no afecta a las demás píldoras ni a la búsqueda", () => {
    expect(ids(filterSongs(songs, { pill: "jubilo" }))).toEqual(["a"]);
    expect(ids(filterSongs(songs, { query: "favorita" }))).toEqual([]);
  });
});

describe("filterSongs con tablatura", () => {
  it("la búsqueda por letra ignora las secciones tab", () => {
    const withTab = song("t", "{title: T}\n{start_of_tab}\nE|--7h9--|\n{end_of_tab}\n{comment: Coro}\nhola");
    expect(ids(filterSongs([withTab], { query: "7h9" }))).toEqual([]);
    expect(ids(filterSongs([withTab], { query: "hola" }))).toEqual(["t"]);
  });
});

describe("groupByLetter", () => {
  it("agrupa por inicial sin tilde, ordenado, con # al final", () => {
    const groups = groupByLetter(songs);
    expect(groups.map((g) => g.letter)).toEqual(["A", "C", "E", "#"]);
    expect(ids(groups[0].songs)).toEqual(["c"]);
    expect(songLetter(songs[3])).toBe("#");
  });

  it("ordena canciones dentro del grupo", () => {
    const more = [...songs, song("e", "{title: Alabad}\nx")];
    expect(ids(groupByLetter(more)[0].songs)).toEqual(["e", "c"]);
  });
});

describe("filterSongSummaries", () => {
  const list = [
    { id: "a", title: "Él es Rey", artist: "Ana", key: "G" },
    { id: "b", title: "Cuan Grande", artist: "Himno", key: "C" },
    { id: "c", title: "Sin datos" },
  ];

  it("sin texto devuelve todo (una copia)", () => {
    const out = filterSongSummaries(list, "  ");
    expect(out).toEqual(list);
    expect(out).not.toBe(list);
  });

  it("busca por título y artista sin importar tildes ni mayúsculas", () => {
    expect(filterSongSummaries(list, "EL ES").map((s) => s.id)).toEqual(["a"]);
    expect(filterSongSummaries(list, "himno").map((s) => s.id)).toEqual(["b"]);
  });

  it("el tono solo coincide exacto, como en el catálogo", () => {
    const keyed = [
      { id: "r", title: "Roca", key: "Em" },
      { id: "s", title: "Sol", key: "E" },
    ];
    expect(filterSongSummaries(keyed, "e").map((s) => s.id)).toEqual(["s"]);
    expect(filterSongSummaries(keyed, "em").map((s) => s.id)).toEqual(["r"]);
  });

  it("tolera canciones sin artista ni tono", () => {
    expect(filterSongSummaries(list, "datos").map((s) => s.id)).toEqual(["c"]);
  });
});

describe("tagLabel y filterByCategory", () => {
  it("muestra tildes en los tags de categoría", async () => {
    const { tagLabel } = await import("./catalog");
    expect(tagLabel("adoracion")).toBe("Adoración");
    expect(tagLabel("jubilo")).toBe("Júbilo");
    expect(tagLabel("navidad")).toBe("navidad");
  });
  it("filtra resúmenes por categoría", async () => {
    const { filterByCategory } = await import("./catalog");
    const songs = [
      { title: "A", tags: ["adoracion"] },
      { title: "B", tags: ["jubilo"] },
      { title: "C" },
    ];
    expect(filterByCategory(songs, "jubilo").map((s) => s.title)).toEqual(["B"]);
    expect(filterByCategory(songs, "all")).toHaveLength(3);
  });
});
