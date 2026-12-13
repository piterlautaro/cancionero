import { describe, expect, it } from "vitest";
import {
  MAX_SEMITONES,
  MIN_SEMITONES,
  clampCapo,
  clampSemitones,
  formatSemitones,
  shiftedKey,
  stepFontSize,
  transposedKey,
} from "./song-view";

describe("song-view", () => {
  it("limita la transposición y el capo", () => {
    expect(clampSemitones(99)).toBe(MAX_SEMITONES);
    expect(clampSemitones(-99)).toBe(MIN_SEMITONES);
    expect(clampSemitones(2.9)).toBe(2);
    expect(clampSemitones(Number.NaN)).toBe(0);
    expect(clampCapo(-1)).toBe(0);
    expect(clampCapo(12)).toBe(7);
    expect(clampCapo(3)).toBe(3);
    expect(clampCapo(8, 8)).toBe(8);
    expect(clampCapo(9, 8)).toBe(8);
    expect(clampCapo(8)).toBe(7);
  });

  it("recorre los tamaños de fuente sin salirse de los extremos", () => {
    expect(stepFontSize("md", 1)).toBe("lg");
    expect(stepFontSize("md", -1)).toBe("sm");
    expect(stepFontSize("sm", -1)).toBe("sm");
    expect(stepFontSize("xl", 1)).toBe("xl");
    expect(stepFontSize("raro", 1)).toBe("lg");
  });

  it("formatea los semitonos", () => {
    expect(formatSemitones(2)).toBe("+2");
    expect(formatSemitones(-3)).toBe("-3");
    expect(formatSemitones(0)).toBe("0");
  });

  it("transpone el tono con la notación y alteraciones elegidas", () => {
    expect(transposedKey("G", 0, { notation: "american", accidentals: "sharp" })).toBe("G");
    expect(transposedKey("G", 1, { notation: "american", accidentals: "sharp" })).toBe("G#");
    expect(transposedKey("G", 1, { notation: "american", accidentals: "flat" })).toBe("Ab");
    expect(transposedKey("G", 2, { notation: "latin", accidentals: "sharp" })).toBe("La");
    expect(transposedKey(undefined, 2, { notation: "latin", accidentals: "sharp" })).toBeNull();
  });

  it("el tono de la entrada de setlist es el transpuesto, en notación americana", () => {
    expect(shiftedKey("G", 0, "sharp")).toBe("G");
    expect(shiftedKey("G", 2, "sharp")).toBe("A");
    expect(shiftedKey("G", 1, "flat")).toBe("Ab");
    expect(shiftedKey(undefined, 2, "sharp")).toBe("");
  });
});
