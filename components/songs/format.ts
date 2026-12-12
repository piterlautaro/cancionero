/** Ruta de la página de una canción. El id se codifica (puede contener espacios o `ñ`). */
export function songHref(id: string): string {
  return `/song/${encodeURIComponent(id)}`;
}

/** `+2`, `-1`; vacío si no hay desplazamiento. */
export function formatShift(semitones: number | undefined): string {
  if (!semitones || !Number.isFinite(semitones)) return "";
  const n = Math.trunc(semitones);
  if (n === 0) return "";
  return n > 0 ? `+${n}` : `${n}`;
}

