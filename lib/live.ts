/** Lógica pura del Modo Atril (sin React): posición en el setlist y vista de cada entrada. */
import { parseChord, semitonesBetween } from "@/lib/chords/transpose";
import { shiftedKey } from "@/lib/song-view";
import type { Accidentals, Song, SetlistEntry } from "@/lib/types";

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

/**
 * Tono que se muestra, en notación americana. Se parte del guardado en la entrada del setlist tal como está
 * (puede ser «Am» aunque la canción diga «A») y se desplaza solo por lo que el usuario transpone sobre el valor
 * inicial. Un tono guardado que no se puede interpretar se muestra tal cual mientras no se transponga; al
 * transponer pasa a seguir el tono de la canción (el contador de semitonos es relativo a él). Sin tono
 * guardado se transpone el de la canción. `undefined` si no hay ninguno.
 */
export function liveKeyLabel(
  song: Pick<Song, "key">,
  entry: Pick<SetlistEntry, "key">,
  semitones: number,
  accidentals: Accidentals,
): string | undefined {
  const saved = entry.key;
  if (saved) {
    const delta = semitones - liveSemitones(song, entry);
    if (delta === 0 || parseChord(saved) !== null) return shiftedKey(saved, delta, accidentals) || undefined;
    return song.key && parseChord(song.key) !== null ? shiftedKey(song.key, semitones, accidentals) : saved;
  }
  return shiftedKey(song.key, semitones, accidentals) || undefined;
}

/** `1 de 5 · Domingo AM` (con `· Espontánea` si la canción se agregó durante el servicio). */
export function liveProgressLabel(index: number, total: number, setlistName: string, spontaneous = false): string {
  return `${index + 1} de ${total} · ${setlistName}${spontaneous ? " · Espontánea" : ""}`;
}

/**
 * Canciones del servicio: las del setlist y, detrás, las espontáneas de la sesión que el setlist no contiene
 * (si el setlist las incorpora después dejan de ser espontáneas y no se repiten).
 */
export function liveEntries(setlistEntries: readonly SetlistEntry[], extras: readonly SetlistEntry[]): SetlistEntry[] {
  const inSetlist = new Set(setlistEntries.map((e) => e.songId));
  const seen = new Set<string>();
  const extra = extras.filter((e) => {
    if (inSetlist.has(e.songId) || seen.has(e.songId)) return false;
    seen.add(e.songId);
    return true;
  });
  return [...setlistEntries, ...extra];
}

/** `true` si la canción solo está en el servicio porque se agregó como espontánea. */
export function liveIsSpontaneous(setlistEntries: readonly SetlistEntry[], songId: string): boolean {
  return !setlistEntries.some((e) => e.songId === songId);
}
