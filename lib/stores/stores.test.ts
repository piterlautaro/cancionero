import { describe, expect, it } from "vitest";
import { addSong, createSetlist } from "@/lib/setlists";
import { createPersistedStore } from "./create-store";
import { sanitizeSidebarPinned } from "./live-sidebar";
import { DEFAULT_PREFERENCES, sanitizePreferences } from "./preferences";
import { MAX_RECENT_SONGS, sanitizeRecentSongs, withRecentSong } from "./recent-songs";
import {
  EMPTY_SETLISTS,
  getActiveSetlist,
  setlistsActions,
  setlistsStore,
  sanitizeSetlists,
  withActive,
  withSelected,
  withSetlistAdded,
  withSetlistRemoved,
  withSetlistUpdated,
} from "./setlists";

describe("createPersistedStore", () => {
  it("notifica a los suscriptores y entrega el valor nuevo", () => {
    const store = createPersistedStore({ key: "cancionero_t", initial: 0 });
    let calls = 0;
    const off = store.subscribe(() => calls++);
    store.set((n) => n + 1);
    store.set(5);
    store.set(5); // sin cambio: no notifica
    expect(store.get()).toBe(5);
    expect(calls).toBe(2);
    off();
    store.set(6);
    expect(calls).toBe(2);
  });
});

describe("preferencias", () => {
  it("completa faltantes y descarta valores inválidos", () => {
    expect(sanitizePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences({ role: "vocalist", notation: "x", baseFontSize: 3 })).toEqual({
      ...DEFAULT_PREFERENCES,
      role: "vocalist",
    });
  });
});

describe("setlists", () => {
  const a = createSetlist("A", "a");
  const b = createSetlist("B", "b");

  it("agrega, selecciona y elimina limpiando activo/seleccionado", () => {
    let s = withSetlistAdded(withSetlistAdded(EMPTY_SETLISTS, a), b);
    expect(s.selectedId).toBe("b");
    s = withActive(s, "b");
    s = withSetlistRemoved(s, "b");
    expect(s.activeId).toBeNull();
    expect(s.selectedId).toBe("a");
    expect(withSetlistRemoved(s, "zzz")).toBe(s);
  });

  it("ignora ids inexistentes al activar o seleccionar", () => {
    const s = withSetlistAdded(EMPTY_SETLISTS, a);
    expect(withActive(s, "x")).toBe(s);
    expect(withSelected(s, "x")).toBe(s);
  });

  it("actualiza un setlist con las operaciones puras", () => {
    let s = withSetlistAdded(EMPTY_SETLISTS, a);
    s = withActive(s, "a");
    s = withSetlistUpdated(s, "a", (x) => addSong(x, "song1", "G"));
    expect(getActiveSetlist(s)?.entries).toHaveLength(1);
    expect(withSetlistUpdated(s, "a", (x) => x)).toBe(s);
  });

  it("createWithSong crea el setlist con su canción en una sola transición", () => {
    let emits = 0;
    const unsubscribe = setlistsStore.subscribe(() => emits++);
    const created = setlistsActions.createWithSong("  Domingo ", "s1", "G");
    unsubscribe();
    expect(emits).toBe(1);
    const state = setlistsStore.get();
    expect(state.selectedId).toBe(created.id);
    expect(state.setlists.find((l) => l.id === created.id)).toMatchObject({
      name: "Domingo",
      entries: [{ songId: "s1", key: "G", capo: 0 }],
    });
  });

  it("create con activate deja el setlist seleccionado y activo en una sola escritura", () => {
    let emits = 0;
    const unsubscribe = setlistsStore.subscribe(() => emits++);
    const a = setlistsActions.create("Activa", true);
    const b = setlistsActions.create("Normal");
    unsubscribe();
    expect(emits).toBe(2);
    const state = setlistsStore.get();
    expect(state.selectedId).toBe(b.id);
    expect(state.activeId).toBe(a.id);
  });

  it("createWithSong guarda el capo de la entrada", () => {
    const created = setlistsActions.createWithSong("Con capo", "s2", "A", 3);
    expect(setlistsStore.get().setlists.find((l) => l.id === created.id)?.entries).toEqual([
      { songId: "s2", key: "A", capo: 3 },
    ]);
  });

  it("sanitiza entradas duplicadas conservando la primera aparición de cada canción", () => {
    const state = sanitizeSetlists({
      setlists: [
        {
          id: "a",
          name: "A",
          entries: [
            { songId: "s1", key: "G", capo: 0 },
            { songId: "s2", key: "C", capo: 0 },
            { songId: "s1", key: "D", capo: 2 },
          ],
        },
        { id: "b", name: "B", entries: [{ songId: "s1", key: "A", capo: 0 }] },
      ],
    });
    expect(state.setlists[0].entries).toEqual([
      { songId: "s1", key: "G", capo: 0 },
      { songId: "s2", key: "C", capo: 0 },
    ]);
    // La unicidad es por setlist, no global.
    expect(state.setlists[1].entries).toHaveLength(1);
  });

  it("sanitiza datos corruptos", () => {
    expect(sanitizeSetlists("basura")).toBe(EMPTY_SETLISTS);
    const s = sanitizeSetlists({
      setlists: [
        { id: "a", name: "A", entries: [{ songId: "s", key: "G", capo: 2 }, { nope: 1 }] },
        { id: "a", name: "dup", entries: [] },
        { id: 3 },
      ],
      activeId: "fantasma",
      selectedId: "a",
    });
    expect(s.setlists).toHaveLength(1);
    expect(s.setlists[0].entries).toEqual([{ songId: "s", key: "G", capo: 2 }]);
    expect(s.activeId).toBeNull();
    expect(s.selectedId).toBe("a");
  });

  it("conserva una deselección explícita", () => {
    const raw = { setlists: [{ id: "a", name: "A", entries: [] }], activeId: null };
    expect(sanitizeSetlists({ ...raw, selectedId: null }).selectedId).toBeNull();
    expect(sanitizeSetlists(raw).selectedId).toBe("a");
  });
});

describe("recientes", () => {
  it("pone al frente sin duplicar y actualiza el tono", () => {
    let l = withRecentSong([], "a", "G");
    l = withRecentSong(l, "b", "D");
    l = withRecentSong(l, "a", "A");
    expect(l).toEqual([
      { songId: "a", key: "A" },
      { songId: "b", key: "D" },
    ]);
  });

  it("limita la cantidad", () => {
    let l: ReturnType<typeof withRecentSong> = [];
    for (let i = 0; i < MAX_RECENT_SONGS + 5; i++) l = withRecentSong(l, `s${i}`, "C");
    expect(l).toHaveLength(MAX_RECENT_SONGS);
    expect(l[0].songId).toBe(`s${MAX_RECENT_SONGS + 4}`);
  });

  it("sanitiza", () => {
    expect(sanitizeRecentSongs([{ songId: "a", key: "G" }, { songId: "a" }, 5])).toEqual([
      { songId: "a", key: "G" },
    ]);
    expect(sanitizeRecentSongs({})).toEqual([]);
  });
});

describe("sanitizeSidebarPinned", () => {
  it("solo true ancla (el texto heredado «true» ya llega como booleano)", () => {
    expect(sanitizeSidebarPinned(true)).toBe(true);
    expect(sanitizeSidebarPinned(JSON.parse("true"))).toBe(true);
  });
  it("todo lo demás es «no anclada»", () => {
    for (const v of [false, "true", "false", "", 1, 0, null, undefined, {}, []]) expect(sanitizeSidebarPinned(v)).toBe(false);
  });
});
