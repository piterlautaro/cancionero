import { SETLISTS_KEY } from "@/lib/keys";
import { addSong, createSetlist } from "@/lib/setlists";
import type { Setlist, SetlistEntry } from "@/lib/types";
import { createPersistedStore } from "./create-store";

export type SetlistsState = {
  setlists: Setlist[];
  /** Setlist que usa el Modo Atril y cuenta el navbar. */
  activeId: string | null;
  /** Pestaña abierta en /setlists. */
  selectedId: string | null;
};

export const EMPTY_SETLISTS: SetlistsState = { setlists: [], activeId: null, selectedId: null };

function sanitizeEntry(raw: unknown): SetlistEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;
  if (typeof e.songId !== "string") return null;
  return {
    songId: e.songId,
    key: typeof e.key === "string" ? e.key : "",
    capo: typeof e.capo === "number" && Number.isFinite(e.capo) ? e.capo : 0,
  };
}

export function sanitizeSetlists(raw: unknown): SetlistsState {
  if (!raw || typeof raw !== "object") return EMPTY_SETLISTS;
  const r = raw as Record<string, unknown>;
  const seen = new Set<string>();
  const setlists: Setlist[] = [];
  for (const item of Array.isArray(r.setlists) ? r.setlists : []) {
    if (!item || typeof item !== "object") continue;
    const s = item as Record<string, unknown>;
    if (typeof s.id !== "string" || typeof s.name !== "string" || seen.has(s.id)) continue;
    seen.add(s.id);
    // Un setlist no repite canciones (`addSong` lo garantiza): los datos restaurados con duplicados conservan solo
    // la primera aparición, porque mover, cambiar el tono y quitar identifican la entrada por `songId`.
    const songIds = new Set<string>();
    const entries = (Array.isArray(s.entries) ? s.entries : [])
      .map(sanitizeEntry)
      .filter((e): e is SetlistEntry => {
        if (e === null || songIds.has(e.songId)) return false;
        songIds.add(e.songId);
        return true;
      });
    setlists.push({ id: s.id, name: s.name, entries });
  }
  const valid = (id: unknown) => (typeof id === "string" && seen.has(id) ? id : null);
  return {
    setlists,
    activeId: valid(r.activeId),
    // `null` explícito = sin selección; el primero solo si falta o el id es inválido.
    selectedId: r.selectedId === null ? null : (valid(r.selectedId) ?? setlists[0]?.id ?? null),
  };
}

/* Transiciones puras: facilitan probar sin React ni storage. */

export function withSetlistAdded(state: SetlistsState, setlist: Setlist): SetlistsState {
  return { ...state, setlists: [...state.setlists, setlist], selectedId: setlist.id };
}

export function withSetlistRemoved(state: SetlistsState, id: string): SetlistsState {
  if (!state.setlists.some((s) => s.id === id)) return state;
  const setlists = state.setlists.filter((s) => s.id !== id);
  return {
    setlists,
    activeId: state.activeId === id ? null : state.activeId,
    selectedId: state.selectedId === id ? (setlists[0]?.id ?? null) : state.selectedId,
  };
}

export function withSetlistUpdated(
  state: SetlistsState,
  id: string,
  update: (setlist: Setlist) => Setlist,
): SetlistsState {
  let changed = false;
  const setlists = state.setlists.map((s) => {
    if (s.id !== id) return s;
    const next = update(s);
    if (next !== s) changed = true;
    return next;
  });
  return changed ? { ...state, setlists } : state;
}

export function withActive(state: SetlistsState, id: string | null): SetlistsState {
  if (id !== null && !state.setlists.some((s) => s.id === id)) return state;
  return state.activeId === id ? state : { ...state, activeId: id };
}

export function withSelected(state: SetlistsState, id: string | null): SetlistsState {
  if (id !== null && !state.setlists.some((s) => s.id === id)) return state;
  return state.selectedId === id ? state : { ...state, selectedId: id };
}

export function getActiveSetlist(state: SetlistsState): Setlist | null {
  return state.setlists.find((s) => s.id === state.activeId) ?? null;
}

export const setlistsStore = createPersistedStore<SetlistsState>({
  key: SETLISTS_KEY,
  initial: EMPTY_SETLISTS,
  sanitize: sanitizeSetlists,
});

export const setlistsActions = {
  /** Crea y selecciona el setlist; con `activate` también lo marca como activo (una sola escritura). */
  create(name: string, activate = false): Setlist {
    const setlist = createSetlist(name);
    setlistsStore.set((s) => {
      const added = withSetlistAdded(s, setlist);
      return activate ? withActive(added, setlist.id) : added;
    });
    return setlist;
  },
  /** Crea el setlist con su primera canción en una única transición (una sola escritura). */
  createWithSong(name: string, songId: string, key: string, capo = 0): Setlist {
    const setlist = addSong(createSetlist(name), songId, key, capo);
    setlistsStore.set((s) => withSetlistAdded(s, setlist));
    return setlist;
  },
  /** Guarda como setlist propio uno recibido por enlace (id nuevo, queda seleccionado) en una sola escritura. */
  importShared(name: string, entries: readonly SetlistEntry[]): Setlist {
    const setlist: Setlist = { ...createSetlist(name), entries: entries.map((e) => ({ ...e })) };
    setlistsStore.set((s) => withSetlistAdded(s, setlist));
    return setlist;
  },
  remove: (id: string) => setlistsStore.set((s) => withSetlistRemoved(s, id)),
  /** Aplica una operación de `lib/setlists.ts` (addSong, moveEntry, …) al setlist `id`. */
  update: (id: string, update: (setlist: Setlist) => Setlist) =>
    setlistsStore.set((s) => withSetlistUpdated(s, id, update)),
  setActive: (id: string | null) => setlistsStore.set((s) => withActive(s, id)),
  select: (id: string | null) => setlistsStore.set((s) => withSelected(s, id)),
};

export function useSetlists() {
  return [setlistsStore.useStore(), setlistsActions] as const;
}

/** Cantidad de canciones del setlist activo (0 si no hay ninguno). */
export function useActiveSetlistCount(): number {
  return getActiveSetlist(setlistsStore.useStore())?.entries.length ?? 0;
}
