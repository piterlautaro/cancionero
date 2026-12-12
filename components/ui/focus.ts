/** Selector de elementos enfocables con teclado. */
export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/**
 * Índice al que debe saltar el foco con Tab / Shift+Tab dentro de un contenedor
 * con `count` elementos enfocables (el índice -1 significa "foco fuera de la lista").
 * Devuelve `null` cuando el navegador puede seguir su orden natural.
 */
export function nextFocusIndex(count: number, current: number, shift: boolean): number | null {
  if (count === 0) return -1; // nada enfocable: el foco se queda en el panel
  if (shift) return current <= 0 ? count - 1 : null;
  return current === -1 || current === count - 1 ? 0 : null;
}
