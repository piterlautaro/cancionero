import { describe, expect, it } from "vitest";
import { liveEntries, liveIsSpontaneous, liveKeyLabel, liveCurrentIndex, liveEffectiveId, liveNeighbors, liveProgressLabel, liveSemitones } from "./live";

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
  it("marca las espontáneas", () =>
    expect(liveProgressLabel(5, 6, "Domingo AM", true)).toBe("6 de 6 · Domingo AM · Espontánea"));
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

describe("liveKeyLabel", () => {
  const label = (songKey: string | undefined, entryKey: string, semitones: number, acc: "sharp" | "flat" = "sharp") =>
    liveKeyLabel({ key: songKey }, { key: entryKey }, semitones, acc);

  it("muestra el tono guardado en la entrada tal cual al abrirla (también con otra calidad, «Am» sobre «A»)", () => {
    expect(label("A", "Am", 0)).toBe("Am");
    expect(label("G", "A", 2)).toBe("A");
    expect(label("C", "Eb", 3, "flat")).toBe("Eb");
  });
  it("se desplaza solo por lo transpuesto sobre el valor inicial", () => {
    expect(label("G", "A", 3)).toBe("A#"); // +1 sobre el inicial (+2)
    expect(label("G", "A", 1)).toBe("G#"); // −1 sobre el inicial
    expect(label("A", "Am", 1)).toBe("A#m"); // conserva la calidad guardada
  });
  it("sin tono en la entrada transpone el de la canción", () => {
    expect(label("G", "", 0)).toBe("G");
    expect(label("G", "", 2)).toBe("A");
  });
  it("sin tono en la canción (o no interpretable) parte del guardado", () => {
    expect(label(undefined, "A", 0)).toBe("A");
    expect(label("??", "D", 0)).toBe("D");
    expect(label("??", "D", 2)).toBe("E");
  });
  it("un tono guardado que no se puede interpretar se muestra tal cual y, al transponer, sigue al de la canción", () => {
    expect(label("A", "xyz", 0)).toBe("xyz");
    expect(label("A", "xyz", 2)).toBe("B");
    expect(label(undefined, "xyz", 2)).toBe("xyz");
    expect(label("??", "xyz", 2)).toBe("xyz"); // ninguno de los dos se puede transponer: se conserva el guardado
  });
  it("sin ninguno no hay tono", () => {
    expect(label(undefined, "", 0)).toBeUndefined();
    expect(label("??", "", 0)).toBe("??");
  });
});


describe("liveEntries / liveIsSpontaneous", () => {
  const extra = (songId: string) => ({ songId, key: "", capo: 0 });
  it("agrega las espontáneas detrás de las del setlist", () => {
    expect(liveEntries(entries, [extra("x"), extra("y")]).map((e) => e.songId)).toEqual(["a", "b", "c", "x", "y"]);
  });
  it("no repite una espontánea que el setlist ya contiene ni una agregada dos veces", () => {
    expect(liveEntries(entries, [extra("b"), extra("x"), extra("x")]).map((e) => e.songId)).toEqual(["a", "b", "c", "x"]);
  });
  it("sin espontáneas devuelve las del setlist", () => expect(liveEntries(entries, [])).toEqual(entries));
  it("es espontánea solo si el setlist no la contiene", () => {
    expect(liveIsSpontaneous(entries, "x")).toBe(true);
    expect(liveIsSpontaneous(entries, "a")).toBe(false);
  });
});
