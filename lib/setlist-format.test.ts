import { describe, expect, it } from "vitest";
import type { Setlist } from "@/lib/types";
import { normalizeListName, setlistSubtitle, songCountLabel } from "./setlist-format";

const sl = (n: number): Setlist => ({
  id: "x",
  name: "X",
  entries: Array.from({ length: n }, (_, i) => ({ songId: `s${i}`, key: "C", capo: 0 })),
});

describe("format", () => {
  it("pluraliza canciones", () => {
    expect(songCountLabel(0)).toBe("0 canciones");
    expect(songCountLabel(1)).toBe("1 canción");
    expect(songCountLabel(5)).toBe("5 canciones");
  });
  it("subtítulo con marca de activo", () => {
    expect(setlistSubtitle(sl(5), true)).toBe("5 canciones · Activo");
    expect(setlistSubtitle(sl(1), false)).toBe("1 canción");
  });
  it("normaliza el nombre de la lista", () => {
    expect(normalizeListName("  Domingo PM ")).toBe("Domingo PM");
    expect(normalizeListName("   ")).toBeNull();
  });
});
