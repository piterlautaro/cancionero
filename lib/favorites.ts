/** Lógica pura de las canciones favoritas (sin React ni storage). Una favorita es el id de la canción. */

/** Normaliza lo leído de storage (puede venir corrupto): solo ids de texto no vacíos, sin repetir y en orden. */
export function sanitizeFavorites(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string" || item === "" || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

export function isFavorite(favorites: readonly string[], songId: string): boolean {
  return favorites.includes(songId);
}

/** Marca o desmarca. Devuelve la misma lista si no hay nada que cambiar, para no escribir en vano. */
export function withFavorite(favorites: string[], songId: string, on: boolean): string[] {
  const has = favorites.includes(songId);
  if (on === has) return favorites;
  return on ? [...favorites, songId] : favorites.filter((id) => id !== songId);
}

export function toggleFavorite(favorites: string[], songId: string): string[] {
  return withFavorite(favorites, songId, !favorites.includes(songId));
}
