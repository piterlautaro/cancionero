import { semitonesBetween } from "@/lib/chords/transpose";
import type { RecentSong } from "@/lib/stores/recent-songs";
import type { Song } from "@/lib/types";

export type RecentItem = {
  song: Song;
  /** Último tono usado (o el original si no se guardó). */
  key: string;
  /** Semitonos respecto al tono original; 0 si no se puede calcular. */
  semitones: number;
};

/** Convierte los recientes guardados en canciones del catálogo; descarta ids que ya no existen. */
export function resolveRecents(recents: readonly RecentSong[], songs: readonly Song[]): RecentItem[] {
  const byId = new Map(songs.map((s) => [s.id, s]));
  const items: RecentItem[] = [];
  for (const r of recents) {
    const song = byId.get(r.songId);
    if (!song) continue;
    const key = r.key || song.key || "";
    const up = song.key && key ? (semitonesBetween(song.key, key) ?? 0) : 0;
    // `semitonesBetween` va de 0 a 11: se muestra el camino corto (-5…+6), como en el legacy.
    const semitones = up > 6 ? up - 12 : up;
    items.push({ song, key, semitones });
  }
  return items;
}
