import { describe, expect, it } from "vitest";
import { takeSessionJSON, writeSessionJSON, listKeys, readJSON, readRaw, writeRaw, remove, writeJSON } from "./storage";

describe("storage en servidor (sin window)", () => {
  it("readJSON devuelve el fallback", () => {
    expect(readJSON("cancionero_x", 42)).toBe(42);
  });
  it("readRaw devuelve null y writeRaw false", () => {
    expect(readRaw("cancionero_x")).toBeNull();
    expect(writeRaw("cancionero_x", "dark")).toBe(false);
  });
  it("sessionStorage: writeSessionJSON false y takeSessionJSON devuelve el fallback", () => {
    expect(writeSessionJSON("k", { a: 1 })).toBe(false);
    expect(takeSessionJSON("k", null)).toBeNull();
  });
  it("listKeys devuelve []", () => {
    expect(listKeys("cancionero_")).toEqual([]);
  });
  it("writeJSON y remove devuelven false sin storage y no lanzan", () => {
    expect(writeJSON("cancionero_x", 1)).toBe(false);
    expect(() => remove("cancionero_x")).not.toThrow();
    expect(remove("cancionero_x")).toBe(false);
  });
});
