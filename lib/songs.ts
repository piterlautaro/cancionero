// Solo servidor: usa `node:fs`. No lo importes desde componentes de cliente.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseChordPro } from "@/lib/chordpro/parse";
import type { Song } from "@/lib/types";

const DEFAULT_DIR = path.join(process.cwd(), "content", "songs");
const EXT = ".cho";

/**
 * Un id es válido si es un nombre de archivo simple: sin separadores, `:`, NUL ni inicio en `.`.
 * Acepta Unicode (`señor`, espacios), es decir, todo lo que `getSongs` puede enumerar.
 */
function isValidId(id: string): boolean {
  return id.length > 0 && !/[\\/:\0]/.test(id) && !id.startsWith(".");
}

/** Todas las canciones de `content/songs/*.cho`, ordenadas por id. Solo servidor. */
export async function getSongs(dir: string = DEFAULT_DIR): Promise<Song[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(EXT) && isValidId(f.slice(0, -EXT.length))).sort();
  return Promise.all(
    files.map(async (f) => {
      const id = f.slice(0, -EXT.length);
      return parseChordPro(await readFile(path.join(dir, f), "utf8"), id);
    }),
  );
}

/** Una canción por `id` (nombre del archivo sin extensión), o `null` si no existe. */
export async function getSong(id: string, dir: string = DEFAULT_DIR): Promise<Song | null> {
  if (!isValidId(id)) return null;
  const file = path.resolve(dir, `${id}${EXT}`);
  if (path.dirname(file) !== path.resolve(dir)) return null;
  try {
    return parseChordPro(await readFile(file, "utf8"), id);
  } catch (err) {
    // ENAMETOOLONG: un id de más de 255 bytes nunca puede ser un archivo existente.
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENAMETOOLONG") return null;
    throw err;
  }
}
