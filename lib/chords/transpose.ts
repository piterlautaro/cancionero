import type { Accidentals } from "@/lib/types";

export const NOTES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
export const NOTES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"] as const;

const NATURAL_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const NOTE_RE = /^([A-G])([#b]?)$/;
const CHORD_RE = /^([A-G][#b]?)(.*)$/;

/** Índice cromático (0–11) de una nota (`C`, `F#`, `Bb`), o `null` si no es una nota válida. */
export function noteIndex(note: string): number | null {
  const m = note.match(NOTE_RE);
  if (!m) return null;
  const delta = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return (NATURAL_INDEX[m[1]] + delta + 12) % 12;
}

export function transposeNote(note: string, steps: number, accidentals: Accidentals = "sharp"): string {
  const idx = noteIndex(note);
  if (idx === null) return note;
  const scale = accidentals === "flat" ? NOTES_FLAT : NOTES_SHARP;
  return scale[(((idx + steps) % 12) + 12) % 12];
}

export type ParsedChord = {
  root: string;
  /** Calidad/extensiones entre la raíz y el bajo (`m7`, `sus4`, …). */
  suffix: string;
  bass?: string;
};

/** Descompone un acorde. Devuelve `null` si no empieza por una nota (p. ej. `N.C.`). */
export function parseChord(chord: string): ParsedChord | null {
  const m = chord.match(CHORD_RE);
  if (!m) return null;
  let suffix = m[2];
  let bass: string | undefined;
  const slash = suffix.lastIndexOf("/");
  if (slash !== -1 && noteIndex(suffix.slice(slash + 1)) !== null) {
    bass = suffix.slice(slash + 1);
    suffix = suffix.slice(0, slash);
  }
  return { root: m[1], suffix, bass };
}

/** Transpone un acorde (incluido su bajo) `steps` semitonos. Lo no reconocible se devuelve igual. */
export function transposeChord(chord: string, steps: number, accidentals: Accidentals = "sharp"): string {
  const parsed = parseChord(chord);
  if (!parsed) return chord;
  const root = transposeNote(parsed.root, steps, accidentals);
  const bass = parsed.bass ? `/${transposeNote(parsed.bass, steps, accidentals)}` : "";
  return `${root}${parsed.suffix}${bass}`;
}

/** Semitonos (0–11) hacia arriba desde `from` hasta `to`; `null` si alguno no es nota válida. */
export function semitonesBetween(from: string, to: string): number | null {
  const a = parseChord(from);
  const b = parseChord(to);
  if (!a || !b) return null;
  const ia = noteIndex(a.root);
  const ib = noteIndex(b.root);
  if (ia === null || ib === null) return null;
  return (((ib - ia) % 12) + 12) % 12;
}
