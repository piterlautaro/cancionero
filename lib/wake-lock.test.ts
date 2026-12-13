import { describe, expect, it, vi } from "vitest";
import {
  createWakeLockController,
  isWakeLockSupported,
  type WakeLockDocumentLike,
  type WakeLockNavigatorLike,
  type WakeLockSentinelLike,
  type WakeLockState,
} from "./wake-lock";

function makeEnv(opts: { visible?: boolean; reject?: boolean; deferred?: boolean } = {}) {
  let settle: { resolve: (s: WakeLockSentinelLike) => void; reject: (e: unknown) => void } | null = null;
  const sentinels: Array<WakeLockSentinelLike & { released: boolean; fireRelease: () => void }> = [];
  const request = vi.fn(() => {
    if (opts.deferred) return new Promise<WakeLockSentinelLike>((resolve, reject) => (settle = { resolve, reject }));
    return grant();
  });
  const grant = async () => {
    if (opts.reject) throw new DOMException("denied", "NotAllowedError");
    const listeners: Array<() => void> = [];
    const s = {
      released: false,
      release: vi.fn(async () => {
        s.released = true;
      }),
      addEventListener: (_t: "release", l: () => void) => listeners.push(l),
      fireRelease: () => listeners.forEach((l) => l()),
    };
    sentinels.push(s);
    return s;
  };
  const nav: WakeLockNavigatorLike = { wakeLock: { request } };
  const visListeners = new Set<() => void>();
  const doc: WakeLockDocumentLike & { visibilityState: string } = {
    visibilityState: opts.visible === false ? "hidden" : "visible",
    addEventListener: (_t, l) => visListeners.add(l),
    removeEventListener: (_t, l) => visListeners.delete(l),
  };
  const states: WakeLockState[] = [];
  const controller = createWakeLockController(nav, doc, (s) => states.push(s));
  const flush = () => new Promise((r) => setTimeout(r, 0));
  const setVisibility = (v: "visible" | "hidden") => {
    doc.visibilityState = v;
    visListeners.forEach((l) => l());
  };
  return { request, sentinels, doc, states, controller, flush, setVisibility, visListeners, rejectPending: (e: unknown) => settle?.reject(e) };
}

describe("isWakeLockSupported", () => {
  it("detecta la API", () => {
    expect(isWakeLockSupported({ wakeLock: { request: async () => ({}) as never } })).toBe(true);
    expect(isWakeLockSupported({})).toBe(false);
    expect(isWakeLockSupported(undefined)).toBe(false);
  });
});

describe("createWakeLockController", () => {
  it("al activar pide un bloqueo de pantalla y queda activo", async () => {
    const e = makeEnv();
    e.controller.setEnabled(true);
    await e.flush();
    expect(e.request).toHaveBeenCalledWith("screen");
    expect(e.states.at(-1)).toEqual({ active: true, failed: false });
  });

  it("al desactivar libera el bloqueo", async () => {
    const e = makeEnv();
    e.controller.setEnabled(true);
    await e.flush();
    e.controller.setEnabled(false);
    expect(e.sentinels[0].released).toBe(true);
    expect(e.states.at(-1)).toEqual({ active: false, failed: false });
  });

  it("no pide nada si la pestaña está oculta, y lo pide al volver a verse", async () => {
    const e = makeEnv({ visible: false });
    e.controller.setEnabled(true);
    await e.flush();
    expect(e.request).not.toHaveBeenCalled();
    e.setVisibility("visible");
    await e.flush();
    expect(e.request).toHaveBeenCalledTimes(1);
    expect(e.states.at(-1)?.active).toBe(true);
  });

  it("el navegador libera el bloqueo al ocultar la pestaña: se refleja y se vuelve a pedir al regresar", async () => {
    const e = makeEnv();
    e.controller.setEnabled(true);
    await e.flush();
    e.setVisibility("hidden");
    e.sentinels[0].fireRelease(); // lo que hace el navegador
    expect(e.states.at(-1)?.active).toBe(false);
    e.setVisibility("visible");
    await e.flush();
    expect(e.request).toHaveBeenCalledTimes(2);
    expect(e.states.at(-1)?.active).toBe(true);
  });

  it("no pide un segundo bloqueo si ya hay uno vigente", async () => {
    const e = makeEnv();
    e.controller.setEnabled(true);
    await e.flush();
    e.setVisibility("visible");
    await e.flush();
    expect(e.request).toHaveBeenCalledTimes(1);
  });

  it("una petición rechazada deja el estado en «falló» sin lanzar", async () => {
    const e = makeEnv({ reject: true });
    e.controller.setEnabled(true);
    await e.flush();
    expect(e.states.at(-1)).toEqual({ active: false, failed: true });
  });

  it("si se desactiva mientras se pide, el bloqueo recién concedido se libera", async () => {
    const e = makeEnv();
    e.controller.setEnabled(true);
    e.controller.setEnabled(false); // antes de que se resuelva la petición
    await e.flush();
    expect(e.sentinels[0].released).toBe(true);
    expect(e.states.at(-1)?.active).toBe(false);
  });

  it("dispose libera el bloqueo y deja de escuchar la visibilidad", async () => {
    const e = makeEnv();
    e.controller.setEnabled(true);
    await e.flush();
    e.controller.dispose();
    expect(e.sentinels[0].released).toBe(true);
    expect(e.visListeners.size).toBe(0);
    e.setVisibility("visible");
    await e.flush();
    expect(e.request).toHaveBeenCalledTimes(1);
  });

  it("el rechazo de un controlador descartado no publica estado (Strict Mode comparte onChange)", async () => {
    const e = makeEnv({ deferred: true });
    e.controller.setEnabled(true); // petición en vuelo
    e.controller.dispose();
    const before = e.states.length;
    e.rejectPending(new DOMException("denied", "NotAllowedError"));
    await e.flush();
    expect(e.states.length).toBe(before);
    expect(e.states.some((s) => s.failed)).toBe(false);
  });

  it("el rechazo de un controlador vigente sí se publica", async () => {
    const e = makeEnv({ deferred: true });
    e.controller.setEnabled(true);
    e.rejectPending(new DOMException("denied", "NotAllowedError"));
    await e.flush();
    expect(e.states.at(-1)).toEqual({ active: false, failed: true });
  });

  it("sin la API no hace nada", async () => {
    const states: WakeLockState[] = [];
    const doc = { visibilityState: "visible", addEventListener: () => {}, removeEventListener: () => {} };
    const c = createWakeLockController({}, doc, (s) => states.push(s));
    c.setEnabled(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(states.at(-1)?.active ?? false).toBe(false);
  });
});
