"use client";

import { chordsVisibleByDefault, fontSizePx } from "@/lib/reading-preferences";
import { usePreferences } from "@/lib/stores/preferences";
import type { Song } from "@/lib/types";
import { ChordSheet } from "./ChordSheet";

/** Contenedor: aplica las preferencias de lectura. Sin barra flotante (P-C4) no hay transposición ni capo. */
export function ChordSheetContainer({ song }: { song: Song }) {
  const [prefs] = usePreferences();
  return (
    <ChordSheet
      song={song}
      notation={prefs.notation}
      accidentals={prefs.accidentals}
      showChords={chordsVisibleByDefault(prefs.role)}
      fontSizePx={fontSizePx(prefs.baseFontSize)}
    />
  );
}
