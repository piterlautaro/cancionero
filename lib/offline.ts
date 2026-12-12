/** Lógica pura de "Actualizar repertorio": limpia SOLO Cache Storage. Nunca toca localStorage ni sessionStorage. */

/** Subconjunto de `CacheStorage` que necesitamos (inyectable en tests). */
export type CacheStorageLike = {
  keys(): Promise<string[]>;
  delete(name: string): Promise<boolean>;
};

export type ClearCachesResult =
  /** `caches` no existe (SSR, navegador sin soporte o contexto no seguro). */
  | { status: "unsupported" }
  | { status: "ok"; cleared: number }
  /** Alguna caché no se pudo listar o borrar; `cleared` cuenta las que sí. */
  | { status: "error"; cleared: number; failed: number };

/** Borra todas las cachés de Cache Storage. No lanza: los errores se devuelven en el resultado. */
export async function clearCacheStorage(cacheStorage: CacheStorageLike | null | undefined): Promise<ClearCachesResult> {
  if (!cacheStorage) return { status: "unsupported" };
  let names: string[];
  try {
    names = await cacheStorage.keys();
  } catch {
    return { status: "error", cleared: 0, failed: 1 };
  }
  const outcomes = await Promise.all(
    names.map(async (name) => {
      try {
        // `delete` devuelve false si la caché ya no existía: no es un fallo.
        await cacheStorage.delete(name);
        return true;
      } catch {
        return false;
      }
    }),
  );
  const cleared = outcomes.filter(Boolean).length;
  const failed = outcomes.length - cleared;
  return failed > 0 ? { status: "error", cleared, failed } : { status: "ok", cleared };
}

/** Texto de estado para el usuario según el resultado. `reload` indica si conviene recargar. */
export function describeClearResult(result: ClearCachesResult): { kind: "ok" | "error"; text: string; reload: boolean } {
  switch (result.status) {
    case "unsupported":
      return {
        kind: "error",
        text: "Este navegador no permite gestionar el almacenamiento offline. Tus datos no se tocaron.",
        reload: false,
      };
    case "error":
      return {
        kind: "error",
        text: `No se pudieron limpiar ${result.failed} caché(s). Tus setlists y ajustes no se tocaron; intenta de nuevo.`,
        reload: false,
      };
    case "ok":
      return {
        kind: "ok",
        text:
          result.cleared === 0
            ? "No había nada en caché. Recargando…"
            : "Repertorio actualizado. Recargando…",
        reload: true,
      };
  }
}
