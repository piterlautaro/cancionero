// Solo servidor: usa `node:fs`. No lo importes desde componentes de cliente.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseChordPro } from "@/lib/chordpro/parse";
import type { Song } from "@/lib/types";

const SONGS_DIR = path.join(process.cwd(), "content", "songs");
const ID_RE = /^[\w.-]+$/;

/** Todas las canciones de `content/songs/*.cho`, ordenadas por id. Solo servidor. */
export async function getSongs(): Promise<Song[]> {
  const files = (await readdir(SONGS_DIR)).filter((f) => f.endsWith(".cho")).sort();
  return Promise.all(
    files.map(async (f) => {
      const id = f.slice(0, -".cho".length);
      return parseChordPro(await readFile(path.join(SONGS_DIR, f), "utf8"), id);
    }),
  );
}

/** Una canción por `id` (nombre del archivo sin extensión), o `null` si no existe. */
export async function getSong(id: string): Promise<Song | null> {
  if (!ID_RE.test(id) || id.includes("..")) return null;
  try {
    return parseChordPro(await readFile(path.join(SONGS_DIR, `${id}.cho`), "utf8"), id);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}
