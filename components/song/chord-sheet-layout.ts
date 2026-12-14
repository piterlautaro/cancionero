import { formatChord } from "@/lib/chords/notation";
import { transposeChord } from "@/lib/chords/transpose";
import type { Accidentals, Line, Notation, Section } from "@/lib/types";

/** Trozo de una línea: un acorde opcional sobre el tramo de letra que empieza en su posición. */
export type LineSegment = { chord: string | null; text: string };

/**
 * Parte una línea en segmentos para alinear cada acorde sobre su sílaba. El texto previo al primer acorde
 * va en un segmento sin acorde; acordes en el mismo offset (o fuera del texto) quedan con texto vacío.
 */
export function segmentLine(line: Line): LineSegment[] {
  const chords = [...line.chords]
    .map((c) => ({ chord: c.chord, offset: Math.min(Math.max(c.offset, 0), line.lyrics.length) }))
    .sort((a, b) => a.offset - b.offset);
  if (chords.length === 0) return [{ chord: null, text: line.lyrics }];

  const segments: LineSegment[] = [];
  if (chords[0].offset > 0) segments.push({ chord: null, text: line.lyrics.slice(0, chords[0].offset) });
  chords.forEach((c, i) => {
    const end = i + 1 < chords.length ? chords[i + 1].offset : line.lyrics.length;
    segments.push({ chord: c.chord, text: line.lyrics.slice(c.offset, end) });
  });
  return segments;
}

export type ChordDisplayOptions = {
  notation: Notation;
  accidentals: Accidentals;
  /** Semitonos de transposición (positivo sube). */
  semitones: number;
  /** Traste del capo: la hoja muestra la postura que se pisa (transposición menos capo). Por defecto 0. */
  capo?: number;
};

/**
 * Texto con el que se muestra un acorde: transpuesto `semitones` y con la notación pedida. Con capo muestra la postura que se
 * pisa (transposición menos capo), igual que el popover de diagrama y el PDF.
 */
export function displayChord(chord: string, o: ChordDisplayOptions): string {
  const steps = o.semitones - (o.capo ?? 0);
  return formatChord(steps % 12 === 0 ? chord : transposeChord(chord, steps, o.accidentals), o.notation);
}

const SECTION_NAMES: Record<Section["type"], string | null> = {
  verse: null,
  chorus: "Coro",
  prechorus: "Pre-coro",
  bridge: "Puente",
  instrumental: "Instrumental",
  tab: "Tablatura",
  other: null,
};

export function sectionTitle(section: Section): string | null {
  return section.label ?? SECTION_NAMES[section.type];
}
