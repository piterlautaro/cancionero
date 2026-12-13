/** Lógica pura del Modo Atril (sin React): posición en el setlist y vista de cada entrada. */
import { semitonesBetween } from "@/lib/chords/transpose";
import type { Song, SetlistEntry } from "@/lib/types";

/** Posición de `songId` en el setlist; si no está (o aún no hay selección) se empieza por la primera canción. */
export function liveCurrentIndex(entries: readonly SetlistEntry[], songId: string | null): number {
  if (entries.length === 0) return -1;
  const i = songId === null ? -1 : entries.findIndex((e) => e.songId === songId);
  return i === -1 ? 0 : i;
}

/**
 * Id de la canción que se muestra: la seleccionada, o la primera si aún no hay selección o la anterior ya no está.
 * El Modo Atril lo guarda como selección para que reordenar el setlist después no cambie la canción en pantalla.
 */
export function liveEffectiveId(entries: readonly SetlistEntry[], songId: string | null): string | null {
  return entries[liveCurrentIndex(entries, songId)]?.songId ?? null;
}

/** Ids de la canción anterior y siguiente (`null` en los extremos o sin posición). */
export function liveNeighbors(
  entries: readonly SetlistEntry[],
  index: number,
): { prev: string | null; next: string | null } {
  if (index < 0 || index >= entries.length) return { prev: null, next: null };
  return { prev: entries[index - 1]?.songId ?? null, next: entries[index + 1]?.songId ?? null };
}

/** Semitonos desde el tono escrito en la canción hasta el tono guardado en la entrada (0 si no se pueden comparar). */
export function liveSemitones(song: Pick<Song, "key">, entry: Pick<SetlistEntry, "key">): number {
  if (!song.key || !entry.key) return 0;
  return semitonesBetween(song.key, entry.key) ?? 0;
}

/** `1 de 5 · Domingo AM`. */
export function liveProgressLabel(index: number, total: number, setlistName: string): string {
  return `${index + 1} de ${total} · ${setlistName}`;
}
