/** Descarga de canciones para el Modo Atril (cliente). Sin React. */
import type { Song } from "@/lib/types";

const cache = new Map<string, Promise<Song | null>>();

/** Un id vacío o con Unicode mal formado (un `\ud800` suelto) nunca puede ser un archivo del catálogo. */
function encodeId(id: string): string | null {
  if (id === "") return null;
  try {
    return encodeURIComponent(id);
  } catch {
    return null;
  }
}

/**
 * `GET /api/songs/<id>`: la canción, o `null` si no existe (404) o el id no puede existir (no se hace petición).
 * Cualquier otro fallo (red, 5xx, respuesta que no es la canción pedida) rechaza y no se cachea, de modo que
 * reintentar vuelve a pedirla. Las respuestas correctas se reutilizan.
 */
export function fetchSong(id: string, fetchImpl: typeof fetch = fetch): Promise<Song | null> {
  const encoded = encodeId(id);
  if (encoded === null) return Promise.resolve(null);
  const cached = cache.get(id);
  if (cached) return cached;
  const request = fetchImpl(`/api/songs/${encoded}`).then(async (res) => {
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const song = (await res.json()) as Partial<Song> | null;
    // Una redirección o un proxy podrían devolver otra cosa (p. ej. el catálogo completo): no es la canción.
    if (!song || song.id !== id || !Array.isArray(song.sections)) throw new Error("Respuesta inválida");
    return song as Song;
  });
  cache.set(id, request);
  request.catch(() => {
    if (cache.get(id) === request) cache.delete(id);
  });
  return request;
}

/** Solo para pruebas. */
export function clearSongCache() {
  cache.clear();
}
