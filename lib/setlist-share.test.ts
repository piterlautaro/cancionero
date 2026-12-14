import { describe, expect, it } from "vitest";
import {
  decodeSetlistToken,
  encodeSetlistToken,
  sharedSetlistPath,
  shareMessage,
  whatsappShareHref,
} from "./setlist-share";

const setlist = {
  name: "Domingo 21 de diciembre — Señor ñandú ✝",
  entries: [
    { songId: "aceite-fresco", key: "G", capo: 2 },
    { songId: "señor", key: "", capo: 0 },
  ],
};

describe("setlist-share", () => {
  it("ida y vuelta conserva nombre (con acentos) y canciones, sin tono ni capo", () => {
    expect(decodeSetlistToken(encodeSetlistToken(setlist))).toEqual({ name: setlist.name, songIds: ["aceite-fresco", "señor"] });
    expect(atob(encodeSetlistToken(setlist).replace(/-/g, "+").replace(/_/g, "/"))).not.toMatch(/"G"/);
  });
  it("el token es seguro para una URL", () => {
    expect(encodeSetlistToken(setlist)).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(sharedSetlistPath(setlist)).toMatch(/^\/shared-setlist\/[A-Za-z0-9_-]+$/);
  });
  it("rechaza tokens corruptos o con forma inválida", () => {
    for (const t of ["", "!!!", "abc", encodeSetlistToken({ name: " ", entries: [] })]) {
      expect(decodeSetlistToken(t)).toBeNull();
    }
    expect(decodeSetlistToken(btoa('{"n":"x","s":"no"}'))).toBeNull();
    expect(decodeSetlistToken(btoa('{"n":"x","s":[1]}'))).toBeNull();
  });
  it("ignora canciones repetidas", () => {
    const t = encodeSetlistToken({ name: "A", entries: [...setlist.entries, setlist.entries[0]] });
    expect(decodeSetlistToken(t)?.songIds).toHaveLength(2);
  });
  it("mensaje de WhatsApp por defecto", () => {
    expect(shareMessage("Mi lista", "https://x/y")).toBe("Te comparto la siguiente setlist: Mi lista. Ábrela aquí: https://x/y");
    expect(whatsappShareHref("Mi lista", "https://x/y")).toBe(
      `https://wa.me/?text=${encodeURIComponent("Te comparto la siguiente setlist: Mi lista. Ábrela aquí: https://x/y")}`,
    );
  });
});
