/** Descarga de canciones para el Modo Atril (cliente). Sin React. */
import type { Song } from "@/lib/types";

const cache = new Map<string, Promise<Song | null>>();

/**
 * `GET /api/songs/<id>`: la canción, o `null` si no existe (404). Cualquier otro fallo (red, 5xx) rechaza y
 * no se cachea, de modo que reintentar vuelve a pedirla. Las respuestas correctas se reutilizan.
 */
export function fetchSong(id: string, fetchImpl: typeof fetch = fetch): Promise<Song | null> {
  const cached = cache.get(id);
  if (cached) return cached;
  const request = fetchImpl(`/api/songs/${encodeURIComponent(id)}`).then(async (res) => {
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Song;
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
