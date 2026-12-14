/** Lógica pura de los ajustes de tono y capo por canción (sin React ni storage). */
import { clampCapo, clampSemitones } from "@/lib/song-view";

export type SongSettings = { semitones: number; capo: number };
export type SongSettingsMap = Record<string, SongSettings>;

/** Normaliza lo leído de storage (puede venir corrupto): ids de texto con enteros dentro de rango. */
export function sanitizeSongSettings(raw: unknown): SongSettingsMap {
  const out: SongSettingsMap = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, value] of Object.entries(raw)) {
    if (!id || !value || typeof value !== "object") continue;
    const { semitones, capo } = value as Record<string, unknown>;
    if (typeof semitones !== "number" || typeof capo !== "number") continue;
    out[id] = { semitones: clampSemitones(semitones), capo: clampCapo(capo, Number.MAX_SAFE_INTEGER) };
  }
  return out;
}

/**
 * Guarda los ajustes de una canción. Si coinciden con los de partida se borra la entrada (así la canción vuelve a
 * seguir su capo original o el tono del setlist). Devuelve el mismo mapa si no hay nada que cambiar.
 */
export function withSongSettings(
  map: SongSettingsMap,
  songId: string,
  settings: SongSettings,
  defaults: SongSettings,
): SongSettingsMap {
  const current = map[songId];
  if (settings.semitones === defaults.semitones && settings.capo === defaults.capo) {
    if (!current) return map;
    const { [songId]: _removed, ...rest } = map;
    return rest;
  }
  if (current && current.semitones === settings.semitones && current.capo === settings.capo) return map;
  return { ...map, [songId]: settings };
}
