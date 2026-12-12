import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Song } from "@/lib/types";
import { SongCard, SongRow, formatShift, songHref } from "./index";

const song: Song = {
  id: "Señor Eres Bueno",
  title: "Señor <Eres> Bueno",
  artist: "Himno",
  key: "G",
  tempo: 72,
  tags: ["adoracion", "favorita", "jubilo"],
  sections: [],
};

describe("format", () => {
  it("songHref codifica el id", () => {
    expect(songHref("Señor Eres Bueno")).toBe("/song/Se%C3%B1or%20Eres%20Bueno");
  });
  it("formatShift", () => {
    expect(formatShift(2)).toBe("+2");
    expect(formatShift(-1)).toBe("-1");
    expect(formatShift(0)).toBe("");
    expect(formatShift(undefined)).toBe("");
    expect(formatShift(NaN)).toBe("");
  });
});

describe("SongRow (SSR)", () => {
  it("muestra título escapado, artista, tono, BPM y tags limitados", () => {
    const html = renderToStaticMarkup(createElement(SongRow, { song }));
    expect(html).toContain("Señor &lt;Eres&gt; Bueno");
    expect(html).toContain("Himno");
    expect(html).toContain(">G<");
    expect(html).toContain("72 BPM");
    expect(html).toContain('href="/song/Se%C3%B1or%20Eres%20Bueno"');
    expect(html).toContain("adoracion");
    expect(html).toContain("favorita");
    expect(html).not.toContain("jubilo");
    expect(html).toContain("+1");
  });
  it("sin onAdd no hay botón; con onAdd sí, con nombre accesible", () => {
    expect(renderToStaticMarkup(createElement(SongRow, { song }))).not.toContain("<button");
    const html = renderToStaticMarkup(createElement(SongRow, { song, onAdd: () => {} }));
    expect(html).toContain("<button");
    expect(html).toContain("Agregar a un setlist: Señor &lt;Eres&gt; Bueno");
  });
  it("displayKey sustituye al tono y favorite añade la estrella", () => {
    const html = renderToStaticMarkup(createElement(SongRow, { song, displayKey: "A", favorite: true }));
    expect(html).toContain(">A<");
    expect(html).toContain("En favoritas");
  });
  it("tolera una canción sin artista, tono ni tags", () => {
    const min: Song = { id: "x", title: "X", tags: [], sections: [] };
    const html = renderToStaticMarkup(createElement(SongRow, { song: min }));
    expect(html).toContain("X");
    expect(html).not.toContain("BPM");
  });
});

describe("SongCard (SSR)", () => {
  it("enlace con tono y desplazamiento", () => {
    const html = renderToStaticMarkup(createElement(SongCard, { song, displayKey: "A", semitones: 2 }));
    expect(html).toContain('href="/song/Se%C3%B1or%20Eres%20Bueno"');
    expect(html).toContain("(+2)");
    expect(html).toContain("Himno");
    expect(html).not.toContain("adoracion");
  });
  it("muestra tags si se piden", () => {
    const html = renderToStaticMarkup(createElement(SongCard, { song, maxTags: 1 }));
    expect(html).toContain("adoracion");
    expect(html).toContain("+2");
  });
});
