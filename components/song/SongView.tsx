"use client";

import { useState } from "react";
import { cx } from "@/components/ui/cx";
import { transposedKey } from "@/lib/song-view";
import type { Song } from "@/lib/types";
import { ChordPopover } from "./ChordPopover";
import { SongFavoriteAction } from "./SongFavoriteAction";
import { SongHeaderBar } from "./SongHeaderBar";
import { SongSetlistAction } from "./SongSetlistAction";
import { ChordSheet } from "./ChordSheet";
import { CompactChordMap } from "./CompactChordMap";
import { MediaPanel } from "./MediaPanel";
import { SongViewBar } from "./SongViewBar";
import { useRecommendedCapos } from "./useRecommendedCapos";
import { useSongViewState } from "./useSongViewState";

/** Contenedor de la canción: estado de lectura + barra flotante + hoja completa o mapa compacto. */
export function SongView({ song }: { song: Song }) {
  const v = useSongViewState(song, { persistId: song.id });
  const [selectedChord, setSelectedChord] = useState<string | null>(null);

  const hasMedia = (song.media?.length ?? 0) > 0;
  const recommendedCapos = useRecommendedCapos(song, v.semitones);

  const shared = {
    song,
    notation: v.notation,
    accidentals: v.accidentals,
    semitones: v.semitones,
    capo: v.capo,
    fontSizePx: v.fontSizePx,
    onChordClick: setSelectedChord,
    // Deja espacio para que la barra flotante (y la navegación móvil) no tape el final de la letra.
    // Con multimedia, ese espacio pasa al final del panel cuando este queda debajo (< xl).
    className: hasMedia ? "pb-6 xl:pb-28" : "pb-36 md:pb-28",
  };

  return (
    // En escritorio (xl) con multimedia el bloque se ensancha desde el centro de la pantalla (con margen, no con `transform`: un transform volvería `fixed` a la barra flotante relativa al bloque, no a la ventana): la hoja conserva su
    // ancho de siempre (54rem) y el panel ocupa lo que se quita a los márgenes. Debajo de xl se apila.
    <div className={cx(hasMedia && "xl:w-[76rem] xl:ml-[calc((100%-76rem)/2)]")}>
      <SongHeaderBar
        song={song}
        keyLabel={transposedKey(song.key, v.semitones, v)}
        semitones={v.semitones}
        capo={v.capo}
        actions={
          <>
            <SongFavoriteAction song={song} />
            <SongSetlistAction song={song} semitones={v.semitones} capo={v.capo} accidentals={v.accidentals} />
          </>
        }
      />
      <div className={cx(hasMedia && "xl:grid xl:grid-cols-[54rem_minmax(0,1fr)] xl:items-start xl:gap-6")}>
        {v.view === "compact" ? (
          <CompactChordMap {...shared} />
        ) : (
          <ChordSheet {...shared} showChords={v.showChords} />
        )}
        {song.media && hasMedia && (
          <MediaPanel media={song.media} className="pb-36 md:pb-28 xl:sticky xl:top-20 xl:py-6" />
        )}
      </div>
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
        keyForSemitones={(n) => transposedKey(song.key, n, v)}
        recommendedCapos={recommendedCapos}
        onSemitonesChange={v.setSemitones}
        onCapoChange={v.setCapo}
        onViewChange={v.setView}
        onToggleChords={v.toggleChords}
        onStepFont={v.stepFont}
      />
    </div>
  );
}
