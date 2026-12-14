import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Song } from "@/lib/types";
import { RecentSongs, resolveRecents } from "./index";

const song = (id: string, key: string, extra: Partial<Song> = {}): Song => ({
  id,
  title: `Título ${id}`,
  key,
  tags: [],
  sections: [],
  ...extra,
});
const songs = [song("a", "G", { artist: "Ana" }), song("b", "E"), song("c", "")];

describe("resolveRecents con tono y capo guardados", () => {
  it("usa lo que el usuario guardó y, en su defecto, el tono original", () => {
    const items = resolveRecents(
      [
        { songId: "a", key: "G" },
        { songId: "b", key: "E" },
      ],
      songs,
      { settings: { a: { semitones: 2, capo: 2 } } },
    );
    expect(items.map((i) => [i.key, i.semitones, i.capo])).toEqual([
      ["A", 2, 2], // G +2, capo 2
      ["E", 0, 0], // sin ajustes: original
    ]);
  });

  it("respeta la notación y las alteraciones elegidas", () => {
    const [item] = resolveRecents([{ songId: "b", key: "E" }], songs, {
      settings: { b: { semitones: 1, capo: 0 } },
      notation: "latin",
      accidentals: "flat",
    });
    expect(item.key).toBe("Fa");
  });

  it("la tarjeta muestra el capo guardado", () => {
    const items = resolveRecents([{ songId: "a", key: "G" }], songs, { settings: { a: { semitones: 0, capo: 3 } } });
    expect(renderToString(createElement(RecentSongs, { items }))).toContain("Capo en el traste 3");
  });
});

describe("resolveRecents", () => {
  it("respeta el orden, calcula el desplazamiento y descarta ids desconocidos", () => {
    const items = resolveRecents(
      [
        { songId: "b", key: "G" },
        { songId: "zzz", key: "C" },
        { songId: "a", key: "F" },
      ],
      songs,
    );
    expect(items.map((i) => i.song.id)).toEqual(["b", "a"]);
    expect(items.map((i) => [i.key, i.semitones])).toEqual([
      ["G", 3],
      ["F", -2],
    ]);
  });

  it("usa el tono original si no se guardó y 0 si no se puede calcular", () => {
    const items = resolveRecents(
      [
        { songId: "a", key: "" },
        { songId: "c", key: "D" },
      ],
      songs,
    );
    expect(items[0]).toMatchObject({ key: "G", semitones: 0 });
    expect(items[1]).toMatchObject({ key: "D", semitones: 0 });
  });
});

describe("RecentSongs (SSR)", () => {
  it("no renderiza nada sin recientes", () => {
    expect(renderToString(createElement(RecentSongs, { items: [] }))).toBe("");
  });

  it("muestra tarjetas con enlace, último tono y desplazamiento", () => {
    const html = renderToString(
      createElement(RecentSongs, { items: resolveRecents([{ songId: "a", key: "A" }], songs) }),
    );
    expect(html).toContain("Recientes");
    expect(html).toContain('href="/song/a"');
    expect(html).toContain("Título a");
    expect(html).toContain("(+2)");
  });

  it("limita las tarjetas visibles", () => {
    const many = Array.from({ length: 6 }, (_, i) => song(`s${i}`, "C"));
    const items = resolveRecents(many.map((s) => ({ songId: s.id, key: "C" })), many);
    const html = renderToString(createElement(RecentSongs, { items, limit: 3 }));
    expect(html.match(/<li/g)).toHaveLength(3);
  });
});
