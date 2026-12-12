import { describe, expect, it } from "vitest";
import {
  ACCIDENTAL_OPTIONS,
  FONT_SIZE_IDS,
  chordsVisibleByDefault,
  fontSizePx,
  previewChords,
} from "./reading-preferences";
import { DEFAULT_PREFERENCES, sanitizePreferences } from "./stores/preferences";

describe("reading-preferences", () => {
  it("la vista previa respeta alteraciones y notación", () => {
    expect(previewChords({ notation: "american", accidentals: "sharp" })).toEqual(["C#", "F#", "G#", "A#m"]);
    expect(previewChords({ notation: "american", accidentals: "flat" })).toEqual(["Db", "Gb", "Ab", "Bbm"]);
    expect(previewChords({ notation: "latin", accidentals: "flat" })).toEqual(["Reb", "Solb", "Lab", "Sibm"]);
  });

  it("fontSizePx cae al tamaño medio con ids desconocidos", () => {
    expect(fontSizePx("sm")).toBe(14);
    expect(fontSizePx("xl")).toBe(20);
    expect(fontSizePx("nope")).toBe(fontSizePx("md"));
  });

  it("el vocalista abre sin acordes", () => {
    expect(chordsVisibleByDefault("vocalist")).toBe(false);
    expect(chordsVisibleByDefault("musician")).toBe(true);
  });

  it("sanitizePreferences solo acepta tamaños conocidos", () => {
    for (const id of FONT_SIZE_IDS) {
      expect(sanitizePreferences({ baseFontSize: id }).baseFontSize).toBe(id);
    }
    expect(sanitizePreferences({ baseFontSize: "gigante" }).baseFontSize).toBe(DEFAULT_PREFERENCES.baseFontSize);
  });

  it("las opciones cubren todos los valores del tipo", () => {
    expect(ACCIDENTAL_OPTIONS.map((o) => o.value)).toEqual(["sharp", "flat"]);
  });
});
