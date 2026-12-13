import { describe, expect, it } from "vitest";
import { isTransposedKey, keySelect, sameKey } from "./setlist-keys";

describe("setlist-keys", () => {
  it("sameKey compara raíz y calidad, no la escritura", () => {
    expect(sameKey("A#", "Bb")).toBe(true);
    expect(sameKey("Dm", "D")).toBe(false);
    expect(sameKey("Em", "Em")).toBe(true);
    expect(sameKey("??", "??")).toBe(true);
  });

  it("isTransposedKey solo avisa si hay tono original distinto", () => {
    expect(isTransposedKey("Em", "Dm")).toBe(true);
    expect(isTransposedKey("Dm", "Dm")).toBe(false);
    expect(isTransposedKey("A#", "Bb")).toBe(false);
    expect(isTransposedKey("G", undefined)).toBe(false);
    expect(isTransposedKey("", "G")).toBe(false);
  });

  it("keySelect: 12 raíces con la calidad original y alteraciones elegidas", () => {
    const sharp = keySelect("Dm", "Dm", "sharp");
    expect(sharp?.options).toHaveLength(12);
    expect(sharp?.options).toContain("C#m");
    expect(sharp?.value).toBe("Dm");
    const flat = keySelect("Dm", "Dm", "flat");
    expect(flat?.options).toContain("Ebm");
    expect(flat?.options).not.toContain("D#m");
  });

  it("keySelect: la opción guardada se resuelve aunque esté escrita con otras alteraciones", () => {
    expect(keySelect("G", "Bb", "sharp")?.value).toBe("A#");
    expect(keySelect("G", "A#", "flat")?.value).toBe("Bb");
  });

  it("keySelect: sin tono original usa el de la entrada; sin ninguno no hay selector", () => {
    expect(keySelect(undefined, "Am", "sharp")?.value).toBe("Am");
    expect(keySelect(undefined, "", "sharp")).toBeNull();
  });

  it("keySelect: si el tono original no se puede analizar usa el guardado", () => {
    const r = keySelect("H", "Dm", "sharp");
    expect(r?.options).toHaveLength(12);
    expect(r?.options).toContain("C#m");
    expect(r?.value).toBe("Dm");
    expect(keySelect("H", "", "sharp")).toBeNull();
  });

  it("isTransposedKey: un original ilegible no cuenta como transposición", () => {
    expect(isTransposedKey("Dm", "H")).toBe(false);
  });

  it("keySelect: un tono guardado que no encaja se conserva como primera opción", () => {
    const r = keySelect("G", "Gsus4", "sharp");
    expect(r?.options[0]).toBe("Gsus4");
    expect(r?.options).toHaveLength(13);
    expect(r?.value).toBe("Gsus4");
  });
});
