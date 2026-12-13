import type { ChordShape } from "@/data/chord-shapes";
import { formatChord, getSpanishChordTitle } from "@/lib/chords/notation";
import { findChordShape } from "@/lib/chords/shapes";
import { transposeChord } from "@/lib/chords/transpose";
import type { Accidentals, Notation } from "@/lib/types";

export type ChordPopoverOptions = {
  /** Semitonos de transposición respecto al tono escrito. */
  semitones: number;
  capo: number;
  notation: Notation;
  accidentals: Accidentals;
};

export type ChordPopoverModel = {
  /** Acorde real que suena (transposición), en la notación elegida. */
  name: string;
  /** Nombre hablado del acorde real (`Mi Menor`). */
  spokenName: string;
  /** Postura que se pisa (transposición menos capo), en la notación elegida. */
  shapeName: string;
  /** `Postura X (Capo N)` cuando hay capo; `null` sin capo. */
  capoLabel: string | null;
  /** Forma del diagrama de la postura; `null` si no hay datos para ese acorde. */
  shape: ChordShape | null;
};

function shift(chord: string, steps: number, accidentals: Accidentals): string {
  return steps % 12 === 0 ? chord : transposeChord(chord, steps, accidentals);
}

/**
 * Datos del popover de un acorde de la `Song` (escrito, sin transponer). Muestra el acorde real
 * (transposición) y dibuja la postura que se pisa (transposición menos capo). Función pura.
 */
export function chordPopoverModel(chord: string, o: ChordPopoverOptions): ChordPopoverModel {
  const real = shift(chord, o.semitones, o.accidentals);
  const played = shift(chord, o.semitones - o.capo, o.accidentals);
  const shapeName = formatChord(played, o.notation);
  return {
    name: formatChord(real, o.notation),
    spokenName: getSpanishChordTitle(real),
    shapeName,
    capoLabel: o.capo > 0 ? `Postura ${shapeName} (Capo ${o.capo})` : null,
    shape: findChordShape(played),
  };
}
