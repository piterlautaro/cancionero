// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hasSaveFailure } from "@/lib/save-status";
import { readStored } from "@/lib/storage";
import { createPersistedStore } from "./create-store";

// jsdom no emite eventos `storage` por escrituras de la misma ventana: cada instancia del store hace de «pestaña»
// y las escrituras de una solo llegan a las demás a través del localStorage compartido (como una pestaña sin evento).
const KEY = "cancionero_t_consistencia";
const list = () => createPersistedStore<string[]>({ key: KEY, initial: [] });
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? "null");
const push = (item: string) => (l: string[]) => [...l, item];

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("relectura antes de escribir", () => {
  it("no pisa lo que otra pestaña guardó entre medias", () => {
    const a = list();
    const b = list();
    a.subscribe(() => {}); // A está escuchando, pero el evento `storage` aún no ha llegado
    a.set(push("a1"));
    b.set(push("b1")); // B parte de lo guardado por A
    a.set(push("a2")); // A tiene una copia desfasada: debe aplicar sobre lo guardado
    expect(stored()).toEqual(["a1", "b1", "a2"]);
    expect(a.get()).toEqual(["a1", "b1", "a2"]);
  });

  it("avisa a los suscriptores si la relectura trajo un valor nuevo aunque el cambio sea nulo", () => {
    const a = list();
    const b = list();
    a.set(push("a1"));
    const onChange = vi.fn();
    a.subscribe(onChange);
    b.set(push("b1"));
    a.set((l) => l); // sin cambio propio
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(a.get()).toEqual(["a1", "b1"]);
  });

  it("clave ausente: si alguien la borró, se parte de `initial`, no de la copia vieja", () => {
    const a = list();
    a.set(push("a1"));
    localStorage.removeItem(KEY);
    a.set(push("a2"));
    expect(stored()).toEqual(["a2"]);
  });

  it("fallo de lectura: se conserva la memoria en lugar de volver a `initial`", () => {
    const a = list();
    a.set(push("a1"));
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    a.set(push("a2"));
    expect(a.get()).toEqual(["a1", "a2"]);
    vi.restoreAllMocks();
    expect(stored()).toEqual(["a1", "a2"]);
  });

  it("valor corrupto en el storage: se trata como vacío y se sobrescribe", () => {
    localStorage.setItem(KEY, "{no es json");
    const a = list();
    a.set(push("a1"));
    expect(stored()).toEqual(["a1"]);
  });

  it("aplica `sanitize` a lo releído", () => {
    const a = createPersistedStore<number[]>({
      key: KEY,
      initial: [],
      sanitize: (raw) => (Array.isArray(raw) ? raw.filter((n): n is number => typeof n === "number") : []),
    });
    a.set((l) => [...l, 1]);
    localStorage.setItem(KEY, JSON.stringify([2, "x", 3]));
    a.set((l) => [...l, 4]);
    expect(stored()).toEqual([2, 3, 4]);
  });
});

describe("escritura fallida", () => {
  it("la memoria manda, se avisa y un guardado posterior lo quita", () => {
    const a = list();
    const failing = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("cuota");
    });
    a.set(push("a1"));
    expect(a.get()).toEqual(["a1"]);
    expect(hasSaveFailure()).toBe(true);

    // Con cambios sin guardar, ni la relectura ni un evento `storage` ajeno los pisan.
    failing.mockRestore();
    localStorage.setItem(KEY, JSON.stringify(["otra-pestaña"]));
    window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    a.set(push("a2"));
    expect(a.get()).toEqual(["a1", "a2"]);
    expect(stored()).toEqual(["a1", "a2"]);
    expect(hasSaveFailure()).toBe(false);
  });
});

describe("readStored", () => {
  it("distingue texto presente, clave ausente y fallo de lectura", () => {
    expect(readStored(KEY)).toEqual({ status: "missing" });
    localStorage.setItem(KEY, "[1]");
    expect(readStored(KEY)).toEqual({ status: "ok", raw: "[1]" });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(readStored(KEY)).toEqual({ status: "error" });
  });
});
