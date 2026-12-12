import { describe, expect, it } from "vitest";
import { analyzeCapoOptions, recommendCapoOptions, shapeChord } from "./capo";
import { formatChord, getSpanishChordTitle } from "./notation";
import { findChordShape, getChordDiagram, getChordShape } from "./shapes";
import { parseChord, semitonesBetween, transposeChord } from "./transpose";

describe("transposeChord", () => {
  it("sube y baja con sostenidos", () => {
    expect(transposeChord("C", 1)).toBe("C#");
    expect(transposeChord("G", 2)).toBe("A");
    expect(transposeChord("C", -1)).toBe("B");
    expect(transposeChord("Em7", 5)).toBe("Am7");
  });

  it("usa bemoles si se pide", () => {
    expect(transposeChord("C", 1, "flat")).toBe("Db");
    expect(transposeChord("A", 1, "flat")).toBe("Bb");
    expect(transposeChord("Dm", 8, "flat")).toBe("Bbm");
  });

  it("acepta entrada con bemoles", () => {
    expect(transposeChord("Bb", 2)).toBe("C");
    expect(transposeChord("Ebm", 0)).toBe("D#m");
  });

  it("transpone el bajo", () => {
    expect(transposeChord("C/G", 2)).toBe("D/A");
    expect(transposeChord("G/B", 1, "flat")).toBe("Ab/C");
  });

  it("es cíclico y soporta pasos grandes o negativos", () => {
    expect(transposeChord("C", 12)).toBe("C");
    expect(transposeChord("C", -25)).toBe("B");
  });

  it("no rompe lo que no es acorde ni sufijos con barra", () => {
    expect(transposeChord("N.C.", 3)).toBe("N.C.");
    expect(transposeChord("C6/9", 2)).toBe("D6/9");
  });
});

describe("parseChord / semitonesBetween", () => {
  it("descompone raíz, sufijo y bajo", () => {
    expect(parseChord("F#m7/C#")).toEqual({ root: "F#", suffix: "m7", bass: "C#" });
    expect(parseChord("Dsus4")).toEqual({ root: "D", suffix: "sus4", bass: undefined });
  });

  it("calcula semitonos entre tonos", () => {
    expect(semitonesBetween("G", "A")).toBe(2);
    expect(semitonesBetween("A", "G")).toBe(10);
    expect(semitonesBetween("Bb", "A#")).toBe(0);
    expect(semitonesBetween("X", "A")).toBeNull();
  });
});

describe("formatChord", () => {
  it("americana no cambia nada", () => {
    expect(formatChord("F#m7", "american")).toBe("F#m7");
  });

  it("convierte a latina", () => {
    expect(formatChord("C", "latin")).toBe("Do");
    expect(formatChord("F#m7", "latin")).toBe("Fa#m7");
    expect(formatChord("Bb", "latin")).toBe("Sib");
    expect(formatChord("G/B", "latin")).toBe("Sol/Si");
    expect(formatChord("N.C.", "latin")).toBe("N.C.");
  });
});

describe("getSpanishChordTitle", () => {
  it("nombra el acorde", () => {
    expect(getSpanishChordTitle("G")).toBe("Sol Mayor");
    expect(getSpanishChordTitle("Em")).toBe("Mi Menor");
    expect(getSpanishChordTitle("D7")).toBe("Re Séptima");
    expect(getSpanishChordTitle("F#")).toBe("Fa# / Solb Mayor");
    expect(getSpanishChordTitle("Bb")).toBe("La# / Sib Mayor");
    expect(getSpanishChordTitle("Em7")).toBe("Mi Menor Séptima");
    expect(getSpanishChordTitle("Dsus4")).toBe("Re sus4");
    expect(getSpanishChordTitle("Bdim")).toBe("Si dim");
    expect(getSpanishChordTitle("Cconstructor")).toBe("Do constructor");
    expect(getSpanishChordTitle("AtoString")).toBe("La toString");
  });
});

describe("capo", () => {
  const chords = ["G", "C", "Em", "D"];

  it("evalúa trastes 0 a 7", () => {
    const opts = analyzeCapoOptions({ originalKey: "G", chords, semitones: 0 });
    expect(opts).toHaveLength(8);
    expect(opts[0]).toMatchObject({ fret: 0, shapeKey: "G", openCount: 4, hasBarre: false, isRecommended: true });
  });

  it("recomienda capo cuando el tono transpuesto exige cejillas", () => {
    // G + 1 semitono = G#: sin capo todo son cejillas; con capo 1 vuelve a posturas de G.
    const opts = analyzeCapoOptions({ originalKey: "G", chords, semitones: 1 });
    expect(opts[0]).toMatchObject({ shapeKey: "G#", hasBarre: true, isRecommended: false });
    expect(opts[1]).toMatchObject({ shapeKey: "G", isRecommended: true });
  });

  it("recommendCapoOptions filtra las recomendadas", () => {
    const rec = recommendCapoOptions({ originalKey: "G", chords, semitones: 2 });
    expect(rec.every((o) => o.isRecommended)).toBe(true);
    expect(rec.map((o) => o.fret)).toContain(2);
  });

  it("deduplica acordes y tolera lista vacía", () => {
    const a = analyzeCapoOptions({ originalKey: "G", chords: ["G", "G", "C"], semitones: 0 });
    expect(a[0].openCount).toBe(2);
    expect(analyzeCapoOptions({ originalKey: "G", chords: [], semitones: 0 })[0].isRecommended).toBe(true);
  });

  it("trata B7 como postura abierta", () => {
    const opt = analyzeCapoOptions({ originalKey: "E", chords: ["E", "B7"], semitones: 0 })[0];
    expect(opt).toMatchObject({ openCount: 2, hasBarre: false, isRecommended: true });
  });

  it("shapeChord resta el capo", () => {
    expect(shapeChord("G", 2, 2)).toBe("G");
    expect(shapeChord("G", 0, 0)).toBe("G");
    expect(shapeChord("Em", 3, 3)).toBe("Em");
  });
});

describe("shapes", () => {
  it("busca formas normalizando bemoles y bajos", () => {
    expect(findChordShape("Am")?.type).toBe("Menor · Abierto");
    expect(findChordShape("Bb")).toEqual(findChordShape("A#"));
    expect(findChordShape("G/B")).toEqual(findChordShape("G"));
    expect(findChordShape("Cmaj9")).toBeNull();
  });

  it("getChordShape cae a la forma estándar", () => {
    expect(getChordShape("Cmaj9").type).toBe("Postura estándar");
  });

  it("geometría de un acorde abierto (C)", () => {
    const d = getChordDiagram(getChordShape("C"));
    expect(d.hasNut).toBe(true);
    expect(d.baseFretLabel).toBeNull();
    expect(d.stringLines).toHaveLength(6);
    expect(d.fretLines).toHaveLength(4);
    expect(d.markers.map((m) => m.kind)).toEqual(["muted", "dot", "dot", "open", "dot", "open"]);
    expect(d.markers[1]).toMatchObject({ kind: "dot", fret: 3, x: 57, y: 30 + 2.5 * 32 });
  });

  it("geometría de una cejilla (F#, traste 2)", () => {
    const d = getChordDiagram(getChordShape("F#"));
    expect(d.hasNut).toBe(false);
    expect(d.baseFretLabel).toEqual({ text: "2fr", x: 24, y: 50 });
  });
});
