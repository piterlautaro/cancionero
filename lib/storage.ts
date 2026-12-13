import { useCallback, useEffect, useRef, useState } from "react";
import { reportSave } from "./save-status";

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Lee y parsea un valor JSON. Devuelve `fallback` si no existe, es inválido o no hay storage. */
export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = getStorage()?.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/**
 * Resultado de leer el texto crudo de una clave, distinguiendo los tres casos que `readJSON`/`readRaw` mezclan:
 * `ok` (hay texto), `missing` (la clave no existe) y `error` (no se pudo leer: sin storage, SSR o `getItem` lanza).
 * Un store que relee antes de escribir necesita saberlo: «ausente» significa que alguien borró el dato, mientras que
 * «error» no dice nada sobre el dato y no debe tratarse como si estuviera vacío.
 */
export type StoredRead = { status: "ok"; raw: string } | { status: "missing" } | { status: "error" };

export function readStored(key: string): StoredRead {
  try {
    const storage = getStorage();
    if (!storage) return { status: "error" };
    const raw = storage.getItem(key);
    return raw === null ? { status: "missing" } : { status: "ok", raw };
  } catch {
    return { status: "error" };
  }
}

/** Serializa y guarda. Devuelve `false` si falló (SSR, cuota, modo privado). */
export function writeJSON(key: string, value: unknown): boolean {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Texto crudo guardado (puede no ser JSON válido). `null` si la clave no existe o no hay storage. */
export function readRaw(key: string): string | null {
  try {
    return getStorage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Guarda el texto tal cual, sin serializar. Devuelve `false` si falló. */
export function writeRaw(key: string, raw: string): boolean {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, raw);
    return true;
  } catch {
    return false;
  }
}

/** Guarda un valor efímero en sessionStorage (sobrevive a una recarga, no a cerrar la pestaña). `false` si falló. */
export function writeSessionJSON(key: string, value: unknown): boolean {
  try {
    if (typeof window === "undefined") return false;
    window.sessionStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Lee y borra un valor efímero de sessionStorage. `fallback` si no existe o es inválido. */
export function takeSessionJSON<T>(key: string, fallback: T): T {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = window.sessionStorage.getItem(key);
    window.sessionStorage.removeItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/** Claves del storage que empiezan por `prefix`. Vacío si no hay storage. */
export function listKeys(prefix: string): string[] {
  try {
    const storage = getStorage();
    if (!storage) return [];
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(prefix)) keys.push(key);
    }
    return keys;
  } catch {
    return [];
  }
}

/** Borra la clave. Devuelve `false` si no se pudo: sin storage accesible o si el storage lanza. */
export function remove(key: string): boolean {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/**
 * Estado persistido. El primer render (servidor y cliente) usa `initial`, y el valor
 * guardado se aplica tras montar, para no provocar errores de hidratación.
 * `hydrated` indica cuándo ya se leyó el storage.
 */
export function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [hydrated, setHydrated] = useState(false);
  const initialRef = useRef(initial);

  useEffect(() => {
    // Leer storage solo es posible en el cliente tras montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(readJSON<T>(key, initialRef.current));
    setHydrated(true);
  }, [key]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        reportSave(key, writeJSON(key, resolved));
        return resolved;
      });
    },
    [key],
  );

  return [value, set, hydrated] as const;
}
