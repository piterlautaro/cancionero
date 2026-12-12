import { RECENT_SONGS_KEY } from "@/lib/keys";
import { createPersistedStore } from "./create-store";

export const MAX_RECENT_SONGS = 10;

export type RecentSong = {
  songId: string;
  /** Último tono con el que se abrió. */
  key: string;
};

export function sanitizeRecentSongs(raw: unknown): RecentSong[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: RecentSong[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    if (typeof r.songId !== "string" || seen.has(r.songId)) continue;
    seen.add(r.songId);
    out.push({ songId: r.songId, key: typeof r.key === "string" ? r.key : "" });
  }
  return out.slice(0, MAX_RECENT_SONGS);
}

/** Pone la canción al frente (sin duplicados) y recorta a `MAX_RECENT_SONGS`. */
export function withRecentSong(list: RecentSong[], songId: string, key: string): RecentSong[] {
  const head = list[0];
  if (head?.songId === songId && head.key === key) return list;
  return [{ songId, key }, ...list.filter((r) => r.songId !== songId)].slice(0, MAX_RECENT_SONGS);
}

export const recentSongsStore = createPersistedStore<RecentSong[]>({
  key: RECENT_SONGS_KEY,
  initial: [],
  sanitize: sanitizeRecentSongs,
});

export const recordRecentSong = (songId: string, key: string) =>
  recentSongsStore.set((list) => withRecentSong(list, songId, key));

export function useRecentSongs() {
  return [recentSongsStore.useStore(), recordRecentSong] as const;
}
