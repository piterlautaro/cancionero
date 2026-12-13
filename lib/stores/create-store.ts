import { useSyncExternalStore } from "react";
import { readJSON, writeJSON } from "@/lib/storage";

type Options<T> = {
  key: string;
  initial: T;
  /** Valida/normaliza lo leído de storage (puede venir corrupto o de otra versión). */
  sanitize?: (raw: unknown) => T;
};

/**
 * Store externo persistido en localStorage, compartido por todos los componentes.
 * El servidor y el primer render del cliente ven `initial`; el valor guardado se
 * aplica después de hidratar (useSyncExternalStore), sin errores de hidratación.
 * No conoce la UI: el hook es solo una vista de `get`/`subscribe`.
 */
export function createPersistedStore<T>({ key, initial, sanitize }: Options<T>) {
  let state = initial;
  let loaded = false;
  /** `true` si el último cambio no se pudo persistir: la memoria es la fuente de verdad. */
  let unsaved = false;
  const listeners = new Set<() => void>();

  const load = () => {
    const raw = readJSON<unknown>(key, undefined);
    state = raw === undefined ? initial : sanitize ? sanitize(raw) : (raw as T);
    loaded = true;
  };

  /** Relee antes de escribir; si la lectura no devuelve nada, conserva la memoria ya cargada. */
  const refresh = () => {
    if (loaded && readJSON<unknown>(key, undefined) === undefined) return;
    load();
  };

  const emit = () => listeners.forEach((l) => l());

  const get = (): T => {
    if (!loaded && typeof window !== "undefined") load();
    return state;
  };

  const set = (next: T | ((prev: T) => T)) => {
    // La caché puede estar desfasada respecto a otras pestañas/instancias (sin suscriptores nadie
    // escucha `storage`; con ellos, el evento puede no haberse procesado aún): se relee siempre
    // antes de aplicar el cambio, salvo que haya cambios sin guardar, donde la memoria manda.
    if (!unsaved && typeof window !== "undefined") refresh();
    const prev = get();
    const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
    if (Object.is(resolved, prev)) return;
    state = resolved;
    loaded = true;
    unsaved = !writeJSON(key, resolved);
    emit();
  };

  const onStorage = (e: StorageEvent) => {
    // `key === null` ocurre cuando se limpia todo el storage.
    if (e.key !== null && e.key !== key) return;
    // Con cambios sin guardar la memoria manda: un evento (posiblemente anterior) no debe pisarlos.
    if (unsaved) return;
    loaded = false;
    emit();
  };

  const subscribe = (listener: () => void) => {
    if (listeners.size === 0 && typeof window !== "undefined") {
      // Los cambios previos sin suscriptores no llegaron como evento: se relee al empezar a escuchar.
      if (!unsaved) loaded = false;
      window.addEventListener("storage", onStorage);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && typeof window !== "undefined") {
        window.removeEventListener("storage", onStorage);
      }
    };
  };

  const useStore = (): T => useSyncExternalStore(subscribe, get, () => initial);

  return { get, set, subscribe, useStore };
}
