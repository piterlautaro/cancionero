import { semitonesBetween } from "@/lib/chords/transpose";
import type { SongSettingsMap } from "@/lib/song-settings";
import { transposedKey } from "@/lib/song-view";
import type { RecentSong } from "@/lib/stores/recent-songs";
import type { Accidentals, Notation, Song } from "@/lib/types";

export type RecentItem = {
  song: Song;
  /** Último tono usado (o el original si no se guardó). */
  key: string;
  /** Semitonos respecto al tono original; 0 si no se puede calcular. */
  semitones: number;
  /** Traste del capo guardado por el usuario; 0 si no hay. */
  capo: number;
};

export type RecentsDisplay = {
  /** Tono y capo que el usuario eligió por canción (id → ajustes). Sin entrada, la canción se muestra original. */
  settings?: SongSettingsMap;
  notation?: Notation;
  accidentals?: Accidentals;
};

/**
 * Convierte los recientes guardados en canciones del catálogo; descarta ids que ya no existen. El tono y el capo son
 * los que el usuario guardó para la canción; en su defecto, los originales.
 */
export function resolveRecents(
  recents: readonly RecentSong[],
  songs: readonly Song[],
  { settings, notation = "american", accidentals = "sharp" }: RecentsDisplay = {},
): RecentItem[] {
  const byId = new Map(songs.map((s) => [s.id, s]));
  const items: RecentItem[] = [];
  for (const r of recents) {
    const song = byId.get(r.songId);
    if (!song) continue;
    const saved = settings?.[r.songId];
    if (saved && song.key) {
      const key = transposedKey(song.key, saved.semitones, { notation, accidentals }) ?? song.key;
      items.push({ song, key, semitones: saved.semitones, capo: saved.capo });
      continue;
    }
    const key = r.key || song.key || "";
    const up = song.key && key ? (semitonesBetween(song.key, key) ?? 0) : 0;
    // `semitonesBetween` va de 0 a 11: se muestra el camino corto (-5…+6), como en el legacy.
    const semitones = up > 6 ? up - 12 : up;
    items.push({ song, key, semitones, capo: saved?.capo ?? 0 });
  }
  return items;
}
