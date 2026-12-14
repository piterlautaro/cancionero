import { describe, expect, it } from "vitest";
import type { Setlist } from "@/lib/types";
import { defaultSetlistName, normalizeListName, setlistSubtitle, songCountLabel } from "./setlist-format";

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

describe("defaultSetlistName (hora de Chile, UTC-3 en diciembre)", () => {
  // 2026-12-14 es lunes; 2026-12-20 es domingo.
  it("de lunes a sábado apunta al domingo siguiente", () => {
    expect(defaultSetlistName(new Date("2026-12-14T15:00:00Z"))).toBe("Domingo 20 de diciembre");
    expect(defaultSetlistName(new Date("2026-12-19T23:00:00Z"))).toBe("Domingo 20 de diciembre");
  });
  it("domingo antes de las 13:00 es el mismo domingo", () => {
    expect(defaultSetlistName(new Date("2026-12-20T03:00:00Z"))).toBe("Domingo 20 de diciembre"); // 00:00 Chile
    expect(defaultSetlistName(new Date("2026-12-20T15:59:00Z"))).toBe("Domingo 20 de diciembre"); // 12:59 Chile
  });
  it("domingo desde las 13:00 es el domingo siguiente", () => {
    expect(defaultSetlistName(new Date("2026-12-20T16:00:00Z"))).toBe("Domingo 27 de diciembre");
  });
  it("cruza de mes y año", () => {
    expect(defaultSetlistName(new Date("2026-12-28T15:00:00Z"))).toBe("Domingo 3 de enero");
  });
});
