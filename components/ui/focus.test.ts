import { describe, expect, it } from "vitest";
import { nextFocusIndex } from "./focus";

describe("nextFocusIndex", () => {
  it("sin enfocables mantiene el foco en el panel", () => {
    expect(nextFocusIndex(0, -1, false)).toBe(-1);
    expect(nextFocusIndex(0, -1, true)).toBe(-1);
  });
  it("Tab en el último vuelve al primero", () => {
    expect(nextFocusIndex(3, 2, false)).toBe(0);
  });
  it("Shift+Tab en el primero salta al último", () => {
    expect(nextFocusIndex(3, 0, true)).toBe(2);
  });
  it("foco fuera de la lista entra por el borde correspondiente", () => {
    expect(nextFocusIndex(3, -1, false)).toBe(0);
    expect(nextFocusIndex(3, -1, true)).toBe(2);
  });
  it("en medio deja el orden natural", () => {
    expect(nextFocusIndex(3, 1, false)).toBeNull();
    expect(nextFocusIndex(3, 1, true)).toBeNull();
  });
});
