import { NOTES_FLAT, NOTES_SHARP, noteIndex, parseChord } from "@/lib/chords/transpose";
import type { Accidentals } from "@/lib/types";

/** Dos tonos son el mismo si tienen la misma nota raíz (`A#` = `Bb`) y la misma calidad (`m`, vacío…). */
export function sameKey(a: string, b: string): boolean {
  const pa = parseChord(a);
  const pb = parseChord(b);
  if (!pa || !pb) return a === b;
  return noteIndex(pa.root) === noteIndex(pb.root) && pa.suffix === pb.suffix;
}

/** El tono de la entrada difiere del original de la canción (hay transposición). */
export function isTransposedKey(entryKey: string, originalKey: string | undefined): boolean {
  // Un tono original que no se puede analizar (metadato libre del `.cho`) no sirve de referencia.
  if (!originalKey || !entryKey || !parseChord(originalKey)) return false;
  return !sameKey(entryKey, originalKey);
}

export type KeySelect = {
  /** Valores (notación americana) de las 12 raíces, con la calidad del tono original. */
  options: string[];
  /** Opción que corresponde al tono guardado en la entrada. */
  value: string;
};

/**
 * Opciones del selector de tono de una entrada: las 12 raíces con la calidad del tono original
 * (`Dm` → `C m`, `C# m`…), escritas con las alteraciones elegidas. Devuelve `null` si no hay tono que elegir
 * (canción sin tono y entrada sin tono). Si el tono guardado no encaja (dato manual), se añade al inicio.
 */
export function keySelect(
  originalKey: string | undefined,
  entryKey: string,
  accidentals: Accidentals,
): KeySelect | null {
  // El tono original manda; si es ilegible (metadato libre del `.cho`) se usa el guardado en la entrada.
  const base = parseChord(originalKey ?? "") ?? parseChord(entryKey);
  if (!base) return null;
  const scale = accidentals === "flat" ? NOTES_FLAT : NOTES_SHARP;
  const options: string[] = scale.map((root) => `${root}${base.suffix}`);
  const current = entryKey || (originalKey ?? "");
  const match = options.find((o) => sameKey(o, current));
  if (match) return { options, value: match };
  return current ? { options: [current, ...options], value: current } : { options, value: options[0] };
}
