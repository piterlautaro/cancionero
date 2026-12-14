import { describe, expect, it } from "vitest";
import { sanitizeSongSettings, withSongSettings } from "./song-settings";

describe("sanitizeSongSettings", () => {
  it("descarta lo que no es un mapa o trae entradas inválidas y acota los valores", () => {
    expect(sanitizeSongSettings(null)).toEqual({});
    expect(sanitizeSongSettings([1])).toEqual({});
    expect(
      sanitizeSongSettings({
        ok: { semitones: 2, capo: 3 },
        fuera: { semitones: 40, capo: -4 },
        malo: { semitones: "2", capo: 1 },
        vacio: null,
      }),
    ).toEqual({ ok: { semitones: 2, capo: 3 }, fuera: { semitones: 11, capo: 0 } });
  });
});

describe("withSongSettings", () => {
  const defaults = { semitones: 0, capo: 0 };

  it("guarda lo que difiere de los valores de partida", () => {
    expect(withSongSettings({}, "a", { semitones: 2, capo: 1 }, defaults)).toEqual({ a: { semitones: 2, capo: 1 } });
  });

  it("borra la entrada al volver a los valores de partida", () => {
    expect(withSongSettings({ a: { semitones: 2, capo: 1 }, b: { semitones: 1, capo: 0 } }, "a", defaults, defaults)).toEqual({
      b: { semitones: 1, capo: 0 },
    });
  });

  it("devuelve el mismo mapa si no hay nada que cambiar", () => {
    const map = { a: { semitones: 2, capo: 1 } };
    expect(withSongSettings(map, "a", { semitones: 2, capo: 1 }, defaults)).toBe(map);
    const empty = {};
    expect(withSongSettings(empty, "a", defaults, defaults)).toBe(empty);
  });
});
