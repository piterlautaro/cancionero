import { describe, expect, it } from "vitest";
import { addSong, changeEntryKey, createSetlist, moveEntry, removeEntry, setlistIdsWithSong } from "./setlists";

const base = () => {
  let s = createSetlist("  Domingo ", "s1");
  s = addSong(s, "a", "G");
  s = addSong(s, "b", "D", 2);
  s = addSong(s, "c", "C");
  return s;
};

describe("setlists", () => {
  it("createSetlist limpia el nombre y usa el id dado o genera uno", () => {
    expect(createSetlist(" Hola ", "x")).toEqual({ id: "x", name: "Hola", entries: [] });
    expect(createSetlist("a").id).toBeTruthy();
  });

  it("addSong agrega al final y no duplica", () => {
    const s = base();
    expect(s.entries.map((e) => e.songId)).toEqual(["a", "b", "c"]);
    expect(s.entries[1]).toEqual({ songId: "b", key: "D", capo: 2 });
    expect(addSong(s, "a", "E")).toBe(s);
  });

  it("removeEntry quita por songId", () => {
    expect(removeEntry(base(), "b").entries.map((e) => e.songId)).toEqual(["a", "c"]);
    const s = base();
    expect(removeEntry(s, "zzz")).toBe(s);
  });

  it("changeEntryKey cambia solo el tono de esa entrada", () => {
    const s = changeEntryKey(base(), "b", "E");
    expect(s.entries.map((e) => e.key)).toEqual(["G", "E", "C"]);
    expect(s.entries[1].capo).toBe(2);
  });

  it("moveEntry reordena y valida índices", () => {
    const s = base();
    expect(moveEntry(s, 0, 2).entries.map((e) => e.songId)).toEqual(["b", "c", "a"]);
    expect(moveEntry(s, 2, 0).entries.map((e) => e.songId)).toEqual(["c", "a", "b"]);
    expect(moveEntry(s, 1, 1)).toBe(s);
    expect(moveEntry(s, -1, 1)).toBe(s);
    expect(moveEntry(s, 0, 3)).toBe(s);
  });

  it("es inmutable", () => {
    const s = base();
    const snapshot = JSON.stringify(s);
    moveEntry(s, 0, 2);
    removeEntry(s, "a");
    changeEntryKey(s, "a", "F");
    addSong(s, "z", "A");
    expect(JSON.stringify(s)).toBe(snapshot);
  });
});

describe("setlistIdsWithSong", () => {
  it("devuelve los ids de los setlists que contienen la canción", () => {
    const a = addSong(createSetlist("A", "a"), "x", "C");
    const b = createSetlist("B", "b");
    const c = addSong(createSetlist("C", "c"), "y", "G");
    expect(setlistIdsWithSong([a, b, c], "x")).toEqual(["a"]);
    expect(setlistIdsWithSong([a, b, c], "z")).toEqual([]);
  });
});
