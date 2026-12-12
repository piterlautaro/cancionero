import { describe, expect, it, vi } from "vitest";
import { clearCacheStorage, describeClearResult, type CacheStorageLike } from "./offline";

function fake(names: string[], failDelete: string[] = []): CacheStorageLike & { deleted: string[] } {
  const deleted: string[] = [];
  return {
    deleted,
    keys: async () => names,
    delete: async (name) => {
      if (failDelete.includes(name)) throw new Error("boom");
      deleted.push(name);
      return true;
    },
  };
}

describe("clearCacheStorage", () => {
  it("reporta unsupported sin caches", async () => {
    expect(await clearCacheStorage(undefined)).toEqual({ status: "unsupported" });
    expect(await clearCacheStorage(null)).toEqual({ status: "unsupported" });
  });
  it("borra todas las cachés", async () => {
    const c = fake(["a", "b"]);
    expect(await clearCacheStorage(c)).toEqual({ status: "ok", cleared: 2 });
    expect(c.deleted).toEqual(["a", "b"]);
  });
  it("sin cachés es ok con 0", async () => {
    expect(await clearCacheStorage(fake([]))).toEqual({ status: "ok", cleared: 0 });
  });
  it("no se detiene ante un borrado fallido", async () => {
    const c = fake(["a", "b", "c"], ["b"]);
    expect(await clearCacheStorage(c)).toEqual({ status: "error", cleared: 2, failed: 1 });
    expect(c.deleted).toEqual(["a", "c"]);
  });
  it("devuelve error si keys() lanza", async () => {
    const c: CacheStorageLike = { keys: vi.fn().mockRejectedValue(new Error("x")), delete: vi.fn() };
    expect(await clearCacheStorage(c)).toEqual({ status: "error", cleared: 0, failed: 1 });
    expect(c.delete).not.toHaveBeenCalled();
  });
  it("no toca localStorage ni sessionStorage", async () => {
    const touched = vi.fn();
    const trap = new Proxy({}, { get: touched });
    vi.stubGlobal("localStorage", trap);
    vi.stubGlobal("sessionStorage", trap);
    await clearCacheStorage(fake(["a"]));
    vi.unstubAllGlobals();
    expect(touched).not.toHaveBeenCalled();
  });
});

describe("describeClearResult", () => {
  it("recarga solo si todo salió bien", () => {
    expect(describeClearResult({ status: "ok", cleared: 2 })).toMatchObject({ kind: "ok", reload: true });
    expect(describeClearResult({ status: "ok", cleared: 0 })).toMatchObject({ kind: "ok", reload: true });
    expect(describeClearResult({ status: "error", cleared: 1, failed: 1 })).toMatchObject({ kind: "error", reload: false });
    expect(describeClearResult({ status: "unsupported" })).toMatchObject({ kind: "error", reload: false });
  });
});
