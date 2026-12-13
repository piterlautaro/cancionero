"use client";

import { useMemo, useState } from "react";
import { analyzeCapoOptions } from "@/lib/chords/capo";
import { transposedKey } from "@/lib/song-view";
import type { Song } from "@/lib/types";
import { ChordPopover } from "./ChordPopover";
import { SongHeaderBar } from "./SongHeaderBar";
import { SongSetlistAction } from "./SongSetlistAction";
import { ChordSheet } from "./ChordSheet";
import { CompactChordMap } from "./CompactChordMap";
import { SongViewBar } from "./SongViewBar";
import { useSongViewState } from "./useSongViewState";

/** Contenedor de la canción: estado de lectura + barra flotante + hoja completa o mapa compacto. */
export function SongView({ song }: { song: Song }) {
  const v = useSongViewState(song);
  const [selectedChord, setSelectedChord] = useState<string | null>(null);

  const recommendedCapos = useMemo(() => {
    if (!song.key) return [];
    const chords = song.sections.flatMap((s) => s.lines.flatMap((l) => l.chords.map((c) => c.chord)));
    return analyzeCapoOptions({ originalKey: song.key, chords, semitones: v.semitones })
      .filter((o) => o.isRecommended)
      .map((o) => o.fret);
  }, [song, v.semitones]);

  const shared = {
    song,
    notation: v.notation,
    accidentals: v.accidentals,
    semitones: v.semitones,
    fontSizePx: v.fontSizePx,
    onChordClick: setSelectedChord,
    // Deja espacio para que la barra flotante (y la navegación móvil) no tape el final de la letra.
    className: "pb-36 md:pb-28",
  };

  return (
    <>
      <SongHeaderBar
        song={song}
        actions={<SongSetlistAction song={song} semitones={v.semitones} capo={v.capo} accidentals={v.accidentals} />}
      />
      {v.view === "compact" ? (
        <CompactChordMap {...shared} />
      ) : (
        <ChordSheet {...shared} showChords={v.showChords} />
      )}
      <ChordPopover
        chord={selectedChord}
        onClose={() => setSelectedChord(null)}
        semitones={v.semitones}
        capo={v.capo}
        notation={v.notation}
        accidentals={v.accidentals}
      />
      <SongViewBar
        semitones={v.semitones}
        capo={v.capo}
        maxCapo={v.maxCapo}
        view={v.view}
        showChords={v.showChords}
        fontSizeId={v.fontSizeId}
        keyLabel={transposedKey(song.key, v.semitones, v)}
        recommendedCapos={recommendedCapos}
        onStepSemitones={v.stepSemitones}
        onCapoChange={v.setCapo}
        onViewChange={v.setView}
        onToggleChords={v.toggleChords}
        onStepFont={v.stepFont}
      />
    </>
  );
}
