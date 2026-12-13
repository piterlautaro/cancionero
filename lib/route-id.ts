/** El segmento de ruta puede llegar codificado (`se%C3%B1or`); un `%` mal formado equivale a un id inexistente. */
export function decodeRouteId(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}
