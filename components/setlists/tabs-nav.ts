/**
 * Pestaña a la que lleva una tecla de navegación (patrón WAI-ARIA de tabs, con selección automática):
 * flechas con vuelta, Inicio y Fin. `null` si la tecla no navega o no hay pestañas.
 */
export function tabIdForKey(ids: readonly string[], current: string | null, key: string): string | null {
  if (ids.length === 0) return null;
  const i = current === null ? -1 : ids.indexOf(current);
  const last = ids.length - 1;
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return ids[i === -1 || i === last ? 0 : i + 1];
    case "ArrowLeft":
    case "ArrowUp":
      return ids[i <= 0 ? last : i - 1];
    case "Home":
      return ids[0];
    case "End":
      return ids[last];
    default:
      return null;
  }
}
