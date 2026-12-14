/** Lógica pura del estado de lectura de una canción (transposición, capo, fuente, vista). Sin React. */
import { MAX_CAPO_FRET } from "@/lib/chords/capo";
import { formatChord } from "@/lib/chords/notation";
import { transposeChord } from "@/lib/chords/transpose";
import { FONT_SIZE_IDS, type FontSizeId } from "@/lib/reading-preferences";
import type { Accidentals, Notation } from "@/lib/types";

export type SongViewMode = "full" | "compact";

export const MIN_SEMITONES = -11;
export const MAX_SEMITONES = 11;

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min <= 0 && max >= 0 ? 0 : min;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

/** Opciones del selector de tono: 5 semitonos hacia abajo y 6 hacia arriba. */
export const TONE_OPTIONS_DOWN = 5;
export const TONE_OPTIONS_UP = 6;

/**
 * Semitonos que ofrece el selector de tono, de -5 a +6 (el 0 es el tono original). Si el valor actual queda fuera
 * (p. ej. uno guardado con un rango mayor) se añade para que el selector siempre pueda mostrarlo.
 */
export function toneOptions(current = 0): number[] {
  const out = Array.from({ length: TONE_OPTIONS_DOWN + TONE_OPTIONS_UP + 1 }, (_, i) => i - TONE_OPTIONS_DOWN);
  if (!out.includes(current)) out.push(current);
  return out.sort((a, b) => a - b);
}

export function clampSemitones(n: number): number {
  return clampInt(n, MIN_SEMITONES, MAX_SEMITONES);
}

/** Traste válido. `max` permite conservar un capo de la canción que supere el máximo recomendable. */
export function clampCapo(n: number, max: number = MAX_CAPO_FRET): number {
  return clampInt(n, 0, Math.max(max, MAX_CAPO_FRET));
}

/** Tamaño de fuente anterior (`-1`) o siguiente (`1`); se queda en los extremos. */
export function stepFontSize(current: string, dir: 1 | -1): FontSizeId {
  const i = FONT_SIZE_IDS.indexOf(current as FontSizeId);
  const from = i === -1 ? FONT_SIZE_IDS.indexOf("md") : i;
  return FONT_SIZE_IDS[Math.min(FONT_SIZE_IDS.length - 1, Math.max(0, from + dir))];
}

/** `+2`, `-1` o `0`. */
export function formatSemitones(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

/** Tono transpuesto en notación americana (la que se guarda en los setlists); `""` si la canción no tiene tono. */
export function shiftedKey(key: string | undefined, semitones: number, accidentals: Accidentals): string {
  if (!key) return "";
  return semitones % 12 === 0 ? key : transposeChord(key, semitones, accidentals);
}

/** Tono con el que se toca/canta: el original transpuesto, en la notación elegida. `null` si la canción no tiene tono. */
export function transposedKey(
  key: string | undefined,
  semitones: number,
  opts: { notation: Notation; accidentals: Accidentals },
): string | null {
  if (!key) return null;
  return formatChord(shiftedKey(key, semitones, opts.accidentals), opts.notation);
}
