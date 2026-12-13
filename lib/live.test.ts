import { describe, expect, it } from "vitest";
import { liveBaseKey, liveCurrentIndex, liveEffectiveId, liveNeighbors, liveProgressLabel, liveSemitones } from "./live";

const entries = ["a", "b", "c"].map((songId) => ({ songId, key: "", capo: 0 }));

describe("liveCurrentIndex", () => {
  it("sin canciones no hay posición", () => expect(liveCurrentIndex([], null)).toBe(-1));
  it("empieza por la primera si no hay selección o ya no existe", () => {
    expect(liveCurrentIndex(entries, null)).toBe(0);
    expect(liveCurrentIndex(entries, "zzz")).toBe(0);
  });
  it("sigue a la canción por id", () => expect(liveCurrentIndex(entries, "c")).toBe(2));
  it("tras reordenar el setlist, la canción recordada conserva su posición nueva", () => {
    const reordered = [entries[1], entries[0], entries[2]];
    expect(liveCurrentIndex(entries, "a")).toBe(0);
    expect(liveCurrentIndex(reordered, "a")).toBe(1);
  });
});

describe("liveNeighbors", () => {
  it("anterior y siguiente", () => expect(liveNeighbors(entries, 1)).toEqual({ prev: "a", next: "c" }));
  it("null en los extremos", () => {
    expect(liveNeighbors(entries, 0)).toEqual({ prev: null, next: "b" });
    expect(liveNeighbors(entries, 2)).toEqual({ prev: "b", next: null });
  });
  it("sin posición válida no hay vecinas", () => {
    expect(liveNeighbors(entries, -1)).toEqual({ prev: null, next: null });
    expect(liveNeighbors(entries, 9)).toEqual({ prev: null, next: null });
  });
});

describe("liveSemitones", () => {
  it("distancia desde el tono de la canción al de la entrada", () => {
    expect(liveSemitones({ key: "G" }, { key: "A" })).toBe(2);
    expect(liveSemitones({ key: "G" }, { key: "G" })).toBe(0);
    expect(liveSemitones({ key: "A" }, { key: "G" })).toBe(10);
  });
  it("0 si falta algún tono o no se puede interpretar", () => {
    expect(liveSemitones({ key: undefined }, { key: "A" })).toBe(0);
    expect(liveSemitones({ key: "G" }, { key: "" })).toBe(0);
    expect(liveSemitones({ key: "G" }, { key: "??" })).toBe(0);
  });
});

describe("liveProgressLabel", () => {
  it("1 de N · nombre", () => expect(liveProgressLabel(0, 5, "Domingo AM")).toBe("1 de 5 · Domingo AM"));
});

describe("liveEffectiveId (selección que adopta LiveStage)", () => {
  it("sin selección adopta la primera canción", () => expect(liveEffectiveId(entries, null)).toBe("a"));
  it("sin canciones no hay id", () => expect(liveEffectiveId([], null)).toBeNull());

  it("regresión: adoptar el id inicial antes de reordenar mantiene la canción en pantalla", () => {
    const adopted = liveEffectiveId(entries, null); // el usuario aún no navegó: se muestra «a»
    const reordered = [entries[1], entries[0], entries[2]];
    expect(liveEffectiveId(reordered, adopted)).toBe("a");
    // Sin adoptar (selección null) el reordenamiento cambiaría la canción: es el fallo que se evita.
    expect(liveEffectiveId(reordered, null)).toBe("b");
  });

  it("si la seleccionada desaparece adopta la primera restante y la conserva tras reordenar", () => {
    const without = entries.filter((e) => e.songId !== "a");
    const fallback = liveEffectiveId(without, "a");
    expect(fallback).toBe("b");
    expect(liveEffectiveId([without[1], without[0]], fallback)).toBe("b");
  });
});

describe("liveBaseKey", () => {
  it("usa el tono de la canción cuando se puede interpretar", () => {
    expect(liveBaseKey({ key: "G" }, { key: "A" })).toBe("G");
    expect(liveBaseKey({ key: "C#m" }, { key: "" })).toBe("C#m");
  });
  it("sin tono en la canción conserva el guardado en la entrada", () => {
    expect(liveBaseKey({ key: undefined }, { key: "A" })).toBe("A");
    expect(liveBaseKey({ key: "" }, { key: "Bb" })).toBe("Bb");
  });
  it("si el tono de la canción no se puede interpretar usa el de la entrada", () => {
    expect(liveBaseKey({ key: "??" }, { key: "D" })).toBe("D");
  });
  it("sin ninguno no hay tono", () => {
    expect(liveBaseKey({ key: undefined }, { key: "" })).toBeUndefined();
    expect(liveBaseKey({ key: "??" }, { key: "" })).toBeUndefined();
  });
});
