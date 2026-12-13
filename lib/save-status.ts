import { useSyncExternalStore } from "react";

/**
 * Señal global de «no se pudo guardar»: las claves cuya última escritura falló (almacenamiento lleno, bloqueado o en
 * modo privado). Los stores la actualizan en cada escritura y la UI muestra un aviso mientras haya alguna. Es un
 * estado en memoria: no se persiste, porque justamente el almacenamiento es lo que falla.
 */
const failedKeys = new Set<string>();
const listeners = new Set<() => void>();
let snapshot = false;

function update() {
  const next = failedKeys.size > 0;
  if (next === snapshot) return;
  snapshot = next;
  listeners.forEach((l) => l());
}

/** Anota el resultado de la última escritura de `key`: `ok = false` activa el aviso; un éxito posterior lo quita. */
export function reportSave(key: string, ok: boolean): void {
  if (ok) failedKeys.delete(key);
  else failedKeys.add(key);
  update();
}

/** `true` si alguna clave tiene su última escritura sin guardar. */
export function hasSaveFailure(): boolean {
  return snapshot;
}

export function subscribeSaveStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Vista reactiva de `hasSaveFailure` (el servidor y el primer render ven `false`). */
export function useSaveFailure(): boolean {
  return useSyncExternalStore(subscribeSaveStatus, hasSaveFailure, () => false);
}
