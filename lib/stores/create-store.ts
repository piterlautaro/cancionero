import { useSyncExternalStore } from "react";
import { reportSave } from "@/lib/save-status";
import { readStored, writeRaw } from "@/lib/storage";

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
 *
 * Política de consistencia (varias pestañas, restauración de un respaldo, etc.): **antes de cada escritura se relee
 * el storage** y el cambio se aplica sobre ese valor, no sobre una copia que pudo quedar desfasada. Al releer se
 * distingue (ver `readStored`):
 * - texto presente → ese es el estado actual (si no es JSON válido se trata como vacío, igual que al cargar);
 * - clave ausente → alguien la borró: se vuelve a `initial`;
 * - fallo de lectura → no se sabe nada del dato: se conserva la memoria en vez de pisarla con `initial`.
 * Si la última escritura falló (`unsaved`), la memoria manda: ni se relee ni se atienden eventos `storage` hasta que
 * una escritura posterior tenga éxito, para no perder cambios que el usuario ya ve en pantalla. Cada escritura
 * informa su resultado a `lib/save-status` para que la UI avise de lo que no se pudo guardar.
 */
export function createPersistedStore<T>({ key, initial, sanitize }: Options<T>) {
  let state = initial;
  let loaded = false;
  /** `true` si el último cambio no se pudo persistir: la memoria es la fuente de verdad. */
  let unsaved = false;
  /** Texto guardado que reflejan `state`/`loaded` (`null` = clave ausente), para detectar cambios ajenos. */
  let lastRaw: string | null = null;
  const listeners = new Set<() => void>();

  const parse = (raw: string | null): T => {
    if (raw === null) return initial;
    try {
      const value: unknown = JSON.parse(raw);
      return sanitize ? sanitize(value) : (value as T);
    } catch {
      return initial;
    }
  };

  /** Lee el storage y adopta su valor. Devuelve `true` si `state` cambió de referencia. */
  const read = (): boolean => {
    const result = readStored(key);
    if (result.status === "error") {
      // Sin saber qué hay guardado no se toca la memoria; la primera vez parte de `initial`.
      loaded = true;
      return false;
    }
    const raw = result.status === "ok" ? result.raw : null;
    if (loaded && raw === lastRaw) return false;
    lastRaw = raw;
    state = parse(raw);
    loaded = true;
    return true;
  };

  const emit = () => listeners.forEach((l) => l());

  const get = (): T => {
    if (!loaded && typeof window !== "undefined") read();
    return state;
  };

  const set = (next: T | ((prev: T) => T)) => {
    // Relectura previa: otra pestaña, un respaldo restaurado o el borrado de la clave pudieron cambiar el dato sin
    // que este store lo supiera. Con cambios sin guardar manda la memoria.
    const refreshed = !unsaved && typeof window !== "undefined" ? read() : false;
    const prev = get();
    const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
    if (Object.is(resolved, prev)) {
      // Sin cambio propio, pero la relectura sí pudo traer un valor nuevo que la UI aún no ve.
      if (refreshed) emit();
      return;
    }
    state = resolved;
    loaded = true;
    let raw: string | null = null;
    try {
      raw = JSON.stringify(resolved);
    } catch {
      raw = null;
    }
    const saved = raw !== null && writeRaw(key, raw);
    if (saved) lastRaw = raw;
    unsaved = !saved;
    reportSave(key, saved);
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
