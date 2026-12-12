import type { Setlist, SetlistEntry } from "@/lib/types";

/** Todas las operaciones son inmutables: devuelven un setlist nuevo y no tocan el original. */

export function createSetlist(name: string, id: string = crypto.randomUUID()): Setlist {
  return { id, name: name.trim(), entries: [] };
}

/** Agrega una canción al final. Si ya está en el setlist, devuelve el mismo setlist. */
export function addSong(setlist: Setlist, songId: string, key: string, capo = 0): Setlist {
  if (setlist.entries.some((e) => e.songId === songId)) return setlist;
  const entry: SetlistEntry = { songId, key, capo };
  return { ...setlist, entries: [...setlist.entries, entry] };
}

export function removeEntry(setlist: Setlist, songId: string): Setlist {
  if (!setlist.entries.some((e) => e.songId === songId)) return setlist;
  return { ...setlist, entries: setlist.entries.filter((e) => e.songId !== songId) };
}

export function changeEntryKey(setlist: Setlist, songId: string, key: string): Setlist {
  if (!setlist.entries.some((e) => e.songId === songId)) return setlist;
  return {
    ...setlist,
    entries: setlist.entries.map((e) => (e.songId === songId ? { ...e, key } : e)),
  };
}

/** Mueve la entrada en `from` a la posición `to`. Índices fuera de rango no cambian nada. */
export function moveEntry(setlist: Setlist, from: number, to: number): Setlist {
  const n = setlist.entries.length;
  if (from === to || from < 0 || from >= n || to < 0 || to >= n) return setlist;
  const entries = [...setlist.entries];
  const [moved] = entries.splice(from, 1);
  entries.splice(to, 0, moved);
  return { ...setlist, entries };
}

/** Ids de los setlists que ya contienen la canción. */
export function setlistIdsWithSong(setlists: readonly Setlist[], songId: string): string[] {
  return setlists.filter((s) => s.entries.some((e) => e.songId === songId)).map((s) => s.id);
}
