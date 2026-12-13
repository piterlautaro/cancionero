import { useMemo } from "react";
import { analyzeCapoOptions } from "@/lib/chords/capo";
import type { Song } from "@/lib/types";

/** Trastes de capo recomendados para la canción con la transposición actual (vacío si no tiene tono). */
export function useRecommendedCapos(song: Pick<Song, "key" | "sections">, semitones: number): number[] {
  return useMemo(() => {
    if (!song.key) return [];
    const chords = song.sections.flatMap((s) => s.lines.flatMap((l) => l.chords.map((c) => c.chord)));
    return analyzeCapoOptions({ originalKey: song.key, chords, semitones })
      .filter((o) => o.isRecommended)
      .map((o) => o.fret);
  }, [song, semitones]);
}
