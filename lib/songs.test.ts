import { describe, expect, it } from "vitest";
import { getSong, getSongs } from "./songs";

describe("songs loader", () => {
  it("lista las canciones de content/songs con id = nombre de archivo", async () => {
    const songs = await getSongs();
    expect(songs.length).toBeGreaterThanOrEqual(2);
    expect(songs.map((s) => s.id)).toContain("sublime-gracia");
    expect(songs.every((s) => s.title && s.sections.length > 0)).toBe(true);
  });

  it("getSong devuelve la canción por id", async () => {
    const song = await getSong("sublime-gracia");
    expect(song?.title).toBe("Sublime Gracia");
    expect(song?.key).toBe("D");
  });

  it("devuelve null si no existe o el id es inválido", async () => {
    expect(await getSong("no-existe")).toBeNull();
    expect(await getSong("../package")).toBeNull();
    expect(await getSong("a/b")).toBeNull();
  });
});
