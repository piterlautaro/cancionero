import type { ChordShape } from "@/data/chord-shapes";

/** Nombres de las cuerdas de la 6.ª a la 1.ª (afinación estándar). */
export const STRING_NAMES = ["6.ª", "5.ª", "4.ª", "3.ª", "2.ª", "1.ª"] as const;

/** Descripción de una cuerda: `5.ª al aire`, `6.ª muteada`, `2.ª traste 3`. */
export function describeString(stringIndex: number, fret: number): string {
  const name = STRING_NAMES[stringIndex] ?? `${stringIndex + 1}`;
  if (fret === -1) return `${name} muteada`;
  if (fret === 0) return `${name} al aire`;
  return `${name} traste ${fret}`;
}

/**
 * Texto accesible del diagrama (`aria-label`/`<title>`). Función pura. Los trastes de la forma
 * son relativos a `baseFret`; aquí se convierten a trastes reales del mástil.
 */
export function chordDiagramLabel(name: string, shape: ChordShape): string {
  const start = shape.baseFret > 1 ? ` desde el traste ${shape.baseFret}` : "";
  const strings = shape.frets
    .map((fret, i) =>
      describeString(i, fret > 0 ? shape.baseFret + fret - 1 : fret),
    )
    .join(", ");
  return `Diagrama del acorde ${name}${start}: ${strings}`;
}
