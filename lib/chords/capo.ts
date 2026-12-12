import { transposeChord } from "./transpose";

/** Posturas que un guitarrista considera abiertas (sin cejilla). */
export const OPEN_FRIENDLY: ReadonlySet<string> = new Set([
  "C", "G", "D", "A", "E", "Am", "Em", "Dm",
  "G7", "C7", "D7", "A7", "E7", "B7", "Am7", "Em7",
  "Dsus4", "Csus2", "G/B",
]);

/** Tonalidades de postura cómodas para recomendar aunque haya algún acorde con cejilla. */
export const COMFORTABLE_SHAPE_KEYS: ReadonlySet<string> = new Set([
  "C", "G", "D", "A", "E", "Am", "Em", "Dm",
]);

export const MAX_CAPO_FRET = 7;

export type CapoOption = {
  fret: number;
  /** Tonalidad de las posturas que se tocan con ese traste (americana, con sostenidos). */
  shapeKey: string;
  /** Cuántos acordes distintos de la canción quedan en postura abierta. */
  openCount: number;
  hasBarre: boolean;
  isRecommended: boolean;
};

export type CapoAnalysisInput = {
  /** Tonalidad original de la canción. */
  originalKey: string;
  /** Acordes de la canción, en su tonalidad original (se deduplican). */
  chords: readonly string[];
  /** Semitonos de transposición aplicados. */
  semitones: number;
};

/** Evalúa los trastes 0..`MAX_CAPO_FRET` y marca cuáles dan posturas cómodas. */
export function analyzeCapoOptions({ originalKey, chords, semitones }: CapoAnalysisInput): CapoOption[] {
  const unique = Array.from(new Set(chords));
  const options: CapoOption[] = [];
  for (let fret = 0; fret <= MAX_CAPO_FRET; fret++) {
    const shapeSteps = semitones - fret;
    const shapeKey = transposeChord(originalKey, shapeSteps);

    let openCount = 0;
    let hasBarre = false;
    for (const c of unique) {
      if (OPEN_FRIENDLY.has(transposeChord(c, shapeSteps))) openCount++;
      else hasBarre = true;
    }

    const ratio = unique.length === 0 ? 1 : openCount / unique.length;
    const isRecommended = !hasBarre || (ratio >= 0.75 && COMFORTABLE_SHAPE_KEYS.has(shapeKey));
    options.push({ fret, shapeKey, openCount, hasBarre, isRecommended });
  }
  return options;
}

/** Solo los trastes recomendados. */
export function recommendCapoOptions(input: CapoAnalysisInput): CapoOption[] {
  return analyzeCapoOptions(input).filter((o) => o.isRecommended);
}

/** Acorde que se pisa en la guitarra dado el tono sonoro (`semitones`) y el capo. */
export function shapeChord(chord: string, semitones: number, capo: number): string {
  return transposeChord(chord, semitones - capo);
}
