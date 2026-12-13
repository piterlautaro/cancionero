import { describe, expect, it } from "vitest";
import {
  applyImportPlan,
  backupFilename,
  createBackup,
  isBackupKey,
  parseStoredValue,
  parseBackup,
  planImport,
  type BackupFile,
} from "./backup";

const NOW = new Date("2026-03-04T10:00:00.000Z");

function file(data: unknown, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ app: "cancionero", version: 1, exportedAt: NOW.toISOString(), data, ...extra });
}

describe("createBackup", () => {
  it("solo incluye claves cancionero_*", () => {
    const b = createBackup(
      [
        ["cancionero_theme", "dark"],
        ["otra_app", 1],
        ["cancionero_", 2],
        ["cancionero_setlists", { lists: [] }],
      ],
      NOW,
    );
    expect(Object.keys(b.data)).toEqual(["cancionero_theme", "cancionero_setlists"]);
    expect(b.exportedAt).toBe(NOW.toISOString());
  });
});

describe("parseStoredValue", () => {
  it("parsea JSON", () => {
    expect(parseStoredValue("cancionero_theme", '"dark"')).toBe("dark");
    expect(parseStoredValue("cancionero_recent_songs", "[]")).toEqual([]);
  });
  it("acepta el tema heredado sin comillas", () => {
    expect(parseStoredValue("cancionero_theme", "dark")).toBe("dark");
    expect(parseStoredValue("cancionero_theme", "light")).toBe("light");
  });
  it("omite valores de claves conocidas que la importación rechazaría", () => {
    expect(parseStoredValue("cancionero_setlists", '{"activeId":null}')).toBeUndefined();
    expect(parseStoredValue("cancionero_setlists", '"basura"')).toBeUndefined();
    expect(parseStoredValue("cancionero_theme", '"rojo"')).toBeUndefined();
    expect(parseStoredValue("cancionero_setlists", '{"setlists":[]}')).toEqual({ setlists: [] });
    expect(parseStoredValue("cancionero_otra", '{"x":1}')).toEqual({ x: 1 });
  });
  it("la sidebar anclada no se valida: un valor raro se conserva (el store lo sanea al leerlo) y no bloquea la importación", () => {
    expect(parseStoredValue("cancionero_live_sidebar_pinned", "true")).toBe(true);
    expect(parseStoredValue("cancionero_live_sidebar_pinned", "false")).toBe(false);
    expect(parseStoredValue("cancionero_live_sidebar_pinned", '"true"')).toBe("true");
    const res = parseBackup(file({ cancionero_live_sidebar_pinned: "true", cancionero_setlists: { setlists: [] } }));
    expect(res.ok).toBe(true);
  });
  it("omite lo no interpretable y las claves ausentes", () => {
    expect(parseStoredValue("cancionero_theme", "azul")).toBeUndefined();
    expect(parseStoredValue("cancionero_setlists", "{roto")).toBeUndefined();
    expect(parseStoredValue("cancionero_theme", null)).toBeUndefined();
  });
});

describe("backupFilename", () => {
  it("usa la fecha ISO", () => {
    expect(backupFilename(NOW)).toBe("respaldo-cancionero-2026-03-04.json");
  });
});

describe("isBackupKey", () => {
  it("exige el prefijo y algo más", () => {
    expect(isBackupKey("cancionero_theme")).toBe(true);
    expect(isBackupKey("cancionero_")).toBe(false);
    expect(isBackupKey("theme")).toBe(false);
    expect(isBackupKey("__proto__")).toBe(false);
  });
});

describe("parseBackup", () => {
  it("acepta un respaldo válido y ve ida y vuelta", () => {
    const original = createBackup([["cancionero_theme", "dark"]], NOW);
    const r = parseBackup(JSON.stringify(original));
    expect(r).toEqual({ ok: true, backup: original, ignoredKeys: [] });
  });

  it("ignora claves ajenas y lo reporta", () => {
    const r = parseBackup(file({ cancionero_theme: "dark", token: "x", __proto__x: 1 }));
    expect(r.ok && r.ignoredKeys.sort()).toEqual(["__proto__x", "token"]);
    expect(r.ok && Object.keys(r.backup.data)).toEqual(["cancionero_theme"]);
  });

  it("no usa __proto__ como clave", () => {
    const r = parseBackup('{"app":"cancionero","version":1,"data":{"__proto__":{"x":1},"cancionero_a":1}}');
    expect(r.ok && Object.keys(r.backup.data)).toEqual(["cancionero_a"]);
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });

  it("rechaza valores con formato inválido en claves conocidas", () => {
    for (const data of [
      { cancionero_setlists: "basura" },
      { cancionero_setlists: { setlists: "x" } },
      { cancionero_theme: "rojo" },
      { cancionero_preferences: [] },
      { cancionero_recent_songs: {} },
    ]) {
      const r = parseBackup(file(data));
      expect(r.ok).toBe(false);
    }
    expect(parseBackup(file({ cancionero_setlists: { setlists: [] }, cancionero_recent_songs: [] })).ok).toBe(true);
  });

  it.each([
    ["JSON inválido", "{no"],
    ["null", "null"],
    ["array", "[]"],
    ["app distinta", JSON.stringify({ app: "otra", version: 1, data: { cancionero_a: 1 } })],
    ["sin versión", JSON.stringify({ app: "cancionero", data: { cancionero_a: 1 } })],
    ["versión futura", file({ cancionero_a: 1 }, { version: 99 })],
    ["versión no entera", file({ cancionero_a: 1 }, { version: 1.5 })],
    ["data no objeto", file([1, 2])],
    ["data ausente", JSON.stringify({ app: "cancionero", version: 1 })],
    ["sin claves válidas", file({ otra: 1 })],
  ])("rechaza: %s", (_name, text) => {
    const r = parseBackup(text);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error.length).toBeGreaterThan(0);
  });
});

describe("planImport", () => {
  const backup: BackupFile = {
    app: "cancionero",
    version: 1,
    exportedAt: "",
    data: { cancionero_setlists: [1], cancionero_theme: "dark" },
  };
  const current = ["cancionero_theme", "cancionero_preferences", "ajena"];

  it("merge escribe sin borrar", () => {
    expect(planImport(current, backup, "merge")).toEqual({ writes: backup.data, removals: [] });
  });

  it("replace borra solo claves cancionero_* que no vienen", () => {
    expect(planImport(current, backup, "replace").removals).toEqual(["cancionero_preferences"]);
  });

  it("nunca escribe claves sin prefijo aunque estén en el objeto", () => {
    const bad = { ...backup, data: { ...backup.data, ajena: 1 } };
    expect(Object.keys(planImport([], bad, "merge").writes)).not.toContain("ajena");
  });
});

describe("applyImportPlan", () => {
  type Opts = { failWriteOf?: string; failRestoreOf?: string; failRemoveOf?: string };
  /** Storage falso con texto crudo; `failWriteOf` falla una vez la escritura JSON de esa clave. */
  function fakeIO(initial: Record<string, string>, opts: Opts = {}) {
    const store = new Map(Object.entries(initial));
    return {
      store,
      io: {
        readRaw: (k: string) => store.get(k) ?? null,
        writeJSON: (k: string, v: unknown) => {
          if (k === opts.failWriteOf) return false;
          store.set(k, JSON.stringify(v));
          return true;
        },
        writeRaw: (k: string, raw: string) => {
          if (k === opts.failRestoreOf) return false;
          store.set(k, raw);
          return true;
        },
        remove: (k: string) => {
          if (k === opts.failRemoveOf) return false;
          store.delete(k);
          return true;
        },
      },
    };
  }

  it("escribe y luego borra", () => {
    const { store, io } = fakeIO({ cancionero_a: "1", cancionero_b: "2" });
    const r = applyImportPlan({ writes: { cancionero_a: 9 }, removals: ["cancionero_b"] }, io);
    expect(r).toEqual({ ok: true });
    expect([...store]).toEqual([["cancionero_a", "9"]]);
  });

  it("si una escritura falla revierte y no borra nada", () => {
    const { store, io } = fakeIO({ cancionero_a: "1", cancionero_b: "2" }, { failWriteOf: "cancionero_c" });
    const r = applyImportPlan(
      { writes: { cancionero_a: 9, cancionero_new: 5, cancionero_c: 7 }, removals: ["cancionero_b"] },
      io,
    );
    expect(r).toEqual({ ok: false, stage: "write", rollbackFailed: [] });
    expect(Object.fromEntries(store)).toEqual({ cancionero_a: "1", cancionero_b: "2" });
  });

  it("restaura el texto original aunque no sea JSON (tema heredado)", () => {
    const { store, io } = fakeIO({ cancionero_theme: "dark" }, { failWriteOf: "cancionero_c" });
    const r = applyImportPlan({ writes: { cancionero_theme: "light", cancionero_c: 1 }, removals: [] }, io);
    expect(r.ok).toBe(false);
    expect(store.get("cancionero_theme")).toBe("dark");
  });

  it("restaura la clave cuya propia escritura falló", () => {
    const { store, io } = fakeIO({ cancionero_theme: "dark" }, { failWriteOf: "cancionero_theme" });
    applyImportPlan({ writes: { cancionero_theme: "light" }, removals: [] }, io);
    expect(store.get("cancionero_theme")).toBe("dark");
  });

  it("reporta las claves que no se pudieron restaurar", () => {
    const { io } = fakeIO({ cancionero_a: "1" }, { failWriteOf: "cancionero_c", failRestoreOf: "cancionero_a" });
    const r = applyImportPlan({ writes: { cancionero_a: 9, cancionero_c: 7 }, removals: [] }, io);
    expect(r).toEqual({ ok: false, stage: "write", rollbackFailed: ["cancionero_a"] });
  });

  it("reporta las claves nuevas que no se pudieron borrar al revertir", () => {
    const { io } = fakeIO({}, { failWriteOf: "cancionero_c", failRemoveOf: "cancionero_new" });
    const r = applyImportPlan({ writes: { cancionero_new: 5, cancionero_c: 7 }, removals: [] }, io);
    expect(r).toEqual({ ok: false, stage: "write", rollbackFailed: ["cancionero_new"] });
  });

  it("propaga los fallos de eliminación en replace", () => {
    const { io } = fakeIO({ cancionero_a: "1", cancionero_b: "2" }, { failRemoveOf: "cancionero_b" });
    const r = applyImportPlan({ writes: { cancionero_a: 9 }, removals: ["cancionero_b"] }, io);
    expect(r).toEqual({ ok: false, stage: "remove", removalFailed: ["cancionero_b"] });
  });
});
