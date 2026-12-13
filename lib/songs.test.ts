import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getSong, getSongs } from "./songs";

describe("songs loader", () => {
  it("lista las canciones de content/songs con id = nombre de archivo", async () => {
    const songs = await getSongs();
    expect(songs.length).toBeGreaterThanOrEqual(100);
    expect(songs.map((s) => s.id)).toContain("acepta");
    expect(songs.every((s) => s.title && s.sections.length > 0)).toBe(true);
  });

  it("todas las canciones tienen tags, tono y ids sin caracteres no ASCII", async () => {
    const songs = await getSongs();
    for (const s of songs) {
      expect(s.tags.length, s.id).toBeGreaterThan(0);
      expect(s.key, s.id).toBeTruthy();
      expect(s.id, s.id).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("getSong devuelve la canción por id", async () => {
    const song = await getSong("acepta");
    expect(song?.title).toBe("Acepta");
    expect(song?.key).toBe("A#");
  });

  it("devuelve null si no existe o el id es inválido", async () => {
    expect(await getSong("no-existe")).toBeNull();
    expect(await getSong("../package")).toBeNull();
    expect(await getSong("..")).toBeNull();
    expect(await getSong("")).toBeNull();
    expect(await getSong("a/b")).toBeNull();
    expect(await getSong("a\\b")).toBeNull();
    expect(await getSong("a\0b")).toBeNull();
    expect(await getSong(".oculto")).toBeNull();
    expect(await getSong("a".repeat(300))).toBeNull();
  });
});

describe("ids con Unicode y espacios", () => {
  let dir: string;
  beforeAll(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "songs-"));
    await writeFile(path.join(dir, "señor mío.cho"), "{title: Señor}\n[C]hola");
    await writeFile(path.join(dir, "normal.cho"), "{title: Normal}\n[G]hola");
    await writeFile(path.join(dir, "nota.txt"), "no es una canción");
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));

  it("todo id enumerado por getSongs se puede cargar con getSong", async () => {
    const songs = await getSongs(dir);
    expect(songs.map((s) => s.id)).toEqual(expect.arrayContaining(["normal", "señor mío"]));
    expect(songs).toHaveLength(2);
    for (const s of songs) {
      expect((await getSong(s.id, dir))?.title).toBe(s.title);
    }
  });

  it("sigue rechazando rutas fuera del directorio", async () => {
    expect(await getSong("../normal", dir)).toBeNull();
  });
});
