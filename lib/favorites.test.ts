import { describe, expect, it } from "vitest";
import { FAVORITES_KEY } from "./keys";
import { isFavorite, sanitizeFavorites, toggleFavorite, withFavorite } from "./favorites";
import { parseBackup, parseStoredValue } from "./backup";

describe("sanitizeFavorites", () => {
  it("conserva ids de texto únicos y en orden", () => {
    expect(sanitizeFavorites(["b", "a", "b", "c"])).toEqual(["b", "a", "c"]);
  });
  it("descarta lo que no es un id: vacíos, números, objetos, null", () => {
    expect(sanitizeFavorites(["a", "", 3, null, { id: "x" }, ["y"], "b"])).toEqual(["a", "b"]);
  });
  it("cualquier cosa que no sea una lista es «sin favoritas»", () => {
    for (const raw of [undefined, null, "a", 1, {}, { 0: "a" }]) expect(sanitizeFavorites(raw)).toEqual([]);
  });
});

describe("withFavorite y toggleFavorite", () => {
  it("marca al final y no repite", () => {
    expect(withFavorite(["a"], "b", true)).toEqual(["a", "b"]);
    const list = ["a", "b"];
    expect(withFavorite(list, "b", true)).toBe(list); // sin cambio: misma referencia, no se escribe
  });
  it("desmarca sin tocar el resto, y no hace nada si no estaba", () => {
    expect(withFavorite(["a", "b", "c"], "b", false)).toEqual(["a", "c"]);
    const list = ["a"];
    expect(withFavorite(list, "x", false)).toBe(list);
  });
  it("toggle alterna y es inmutable", () => {
    const list = ["a"];
    expect(toggleFavorite(list, "b")).toEqual(["a", "b"]);
    expect(toggleFavorite(["a", "b"], "a")).toEqual(["b"]);
    expect(list).toEqual(["a"]);
  });
  it("isFavorite", () => {
    expect(isFavorite(["a", "b"], "b")).toBe(true);
    expect(isFavorite(["a"], "z")).toBe(false);
  });
});

describe("respaldo", () => {
  it("las favoritas se exportan y se importan", () => {
    expect(parseStoredValue(FAVORITES_KEY, '["a","b"]')).toEqual(["a", "b"]);
    const file = JSON.stringify({ app: "cancionero", version: 1, exportedAt: "", data: { [FAVORITES_KEY]: ["a"] } });
    expect(parseBackup(file).ok).toBe(true);
  });
  it("un valor que no es lista no se exporta ni se importa", () => {
    expect(parseStoredValue(FAVORITES_KEY, '{"a":1}')).toBeUndefined();
    const file = JSON.stringify({ app: "cancionero", version: 1, exportedAt: "", data: { [FAVORITES_KEY]: {} } });
    expect(parseBackup(file).ok).toBe(false);
  });
});
