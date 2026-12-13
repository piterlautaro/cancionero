/**
 * Control de «mantener la pantalla encendida» con la Screen Wake Lock API. Sin React y con `navigator`/`document`
 * inyectables para poder probarlo. El navegador libera el bloqueo solo cuando la pestaña se oculta: al volver a
 * verse, si sigue activado, se pide de nuevo.
 */

export type WakeLockSentinelLike = {
  release(): Promise<void>;
  addEventListener(type: "release", listener: () => void): void;
};

export type WakeLockNavigatorLike = {
  wakeLock?: { request(type: "screen"): Promise<WakeLockSentinelLike> };
};

export type WakeLockDocumentLike = {
  visibilityState: string;
  addEventListener(type: "visibilitychange", listener: () => void): void;
  removeEventListener(type: "visibilitychange", listener: () => void): void;
};

export type WakeLockState = {
  /** Hay un bloqueo vigente ahora mismo. */
  active: boolean;
  /** La última petición falló (permiso denegado, ahorro de batería…). */
  failed: boolean;
};

export function isWakeLockSupported(nav: WakeLockNavigatorLike | undefined): boolean {
  return Boolean(nav?.wakeLock && typeof nav.wakeLock.request === "function");
}

export type WakeLockController = {
  /** Activa o desactiva el bloqueo. */
  setEnabled(enabled: boolean): void;
  /** Libera el bloqueo y deja de escuchar. */
  dispose(): void;
};

export function createWakeLockController(
  nav: WakeLockNavigatorLike,
  doc: WakeLockDocumentLike,
  onChange: (state: WakeLockState) => void,
): WakeLockController {
  let enabled = false;
  let disposed = false;
  let pending = false;
  let failed = false;
  let sentinel: WakeLockSentinelLike | null = null;

  const emit = () => onChange({ active: sentinel !== null, failed });
  const quietRelease = (s: WakeLockSentinelLike) => s.release().catch(() => {});

  async function acquire() {
    if (!isWakeLockSupported(nav) || sentinel || pending || disposed) return;
    pending = true;
    try {
      const s = await nav.wakeLock!.request("screen");
      pending = false;
      // Si mientras tanto se desactivó o se desmontó, no se queda con un bloqueo que nadie pidió.
      if (disposed || !enabled) {
        quietRelease(s);
        return;
      }
      sentinel = s;
      failed = false;
      s.addEventListener("release", () => {
        if (sentinel === s) {
          sentinel = null;
          emit();
        }
      });
    } catch {
      pending = false;
      // Un controlador descartado no publica nada (p. ej. el primero de Strict Mode, que comparte `onChange`).
      if (disposed) return;
      failed = true;
    }
    emit();
  }

  function release() {
    const s = sentinel;
    sentinel = null;
    if (s) quietRelease(s);
  }

  const onVisibility = () => {
    if (enabled && doc.visibilityState === "visible") void acquire();
  };
  doc.addEventListener("visibilitychange", onVisibility);

  return {
    setEnabled(next) {
      if (disposed || next === enabled) return;
      enabled = next;
      if (enabled) {
        failed = false;
        if (doc.visibilityState === "visible") void acquire();
      } else {
        release();
        failed = false;
        emit();
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      enabled = false;
      doc.removeEventListener("visibilitychange", onVisibility);
      release();
    },
  };
}
