"use client";

import { useCallback, useState } from "react";
import { chordsVisibleByDefault, fontSizePx } from "@/lib/reading-preferences";
import { usePreferences } from "@/lib/stores/preferences";
import { songSettingsStore, useSongSettings } from "@/lib/stores/song-settings";
import { withSongSettings } from "@/lib/song-settings";
import {
  clampCapo,
  clampSemitones,
  stepFontSize,
  type SongViewMode,
} from "@/lib/song-view";
import type { Song } from "@/lib/types";
import type { FontSizeId } from "@/lib/reading-preferences";

/**
 * Estado de lectura de una canción, compartido por la barra flotante, la hoja y (más adelante) el popover de
 * acordes y el modo en vivo. Fuente y visibilidad de acordes solo se guardan como cambio respecto a las
 * preferencias, así que siguen a las preferencias mientras no se toquen. Tono y capo viven en memoria, salvo que se
 * pase `persistId`: entonces se leen y se guardan en localStorage por canción.
 */
export type SongViewStateOptions = {
  /** Transposición con la que empieza la canción (p. ej. la del tono guardado en el setlist). */
  initialSemitones?: number;
  /**
   * Cuando cambia, la transposición y el capo vuelven a su valor inicial (se usa al pasar de una canción a otra
   * en el Modo Atril). Fuente, acordes y vista no se tocan: valen para toda la sesión.
   */
  resetKey?: string | null;
  /**
   * Id de la canción cuyo tono y capo se persisten en localStorage y se leen de allí. Sin él (Modo Atril, donde
   * mandan los valores de la entrada del setlist) el estado es solo de la sesión.
   */
  persistId?: string;
};

export function useSongViewState(song: Pick<Song, "capo">, options: SongViewStateOptions = {}) {
  const [prefs] = usePreferences();
  const { persistId } = options;
  const saved = useSongSettings()[persistId ?? ""];
  const initialSemitones = clampSemitones(options.initialSemitones ?? 0);
  const [localSemitones, setSemitonesRaw] = useState(initialSemitones);
  // El capo escrito en la canción se respeta aunque pase del máximo que ofrece la barra por defecto.
  const songCapo = Math.max(0, song.capo ?? 0);
  const [localCapo, setCapoRaw] = useState(songCapo);
  // Reinicio al cambiar `resetKey`: se ajusta durante el render (React lo repite antes de pintar), sin parpadeo.
  const [seenResetKey, setSeenResetKey] = useState(options.resetKey);
  if (options.resetKey !== seenResetKey) {
    setSeenResetKey(options.resetKey);
    setSemitonesRaw(initialSemitones);
    setCapoRaw(songCapo);
  }
  const [view, setView] = useState<SongViewMode>("full");
  const [chordsOverride, setChordsOverride] = useState<boolean | null>(null);
  const [fontOverride, setFontOverride] = useState<FontSizeId | null>(null);

  const showChords = chordsOverride ?? chordsVisibleByDefault(prefs.role);
  const fontSizeId = fontOverride ?? (prefs.baseFontSize as FontSizeId);

  // Con `persistId` manda lo guardado (o los valores de partida si no hay nada); sin él, el estado de la sesión.
  const semitones = persistId ? clampSemitones(saved?.semitones ?? initialSemitones) : localSemitones;
  const capo = persistId ? clampCapo(saved?.capo ?? songCapo, songCapo) : localCapo;

  const persist = useCallback(
    (next: { semitones: number; capo: number }) => {
      if (!persistId) return;
      songSettingsStore.set((map) =>
        withSongSettings(map, persistId, next, { semitones: initialSemitones, capo: songCapo }),
      );
    },
    [persistId, initialSemitones, songCapo],
  );

  const setSemitones = useCallback(
    (n: number) => {
      const next = clampSemitones(n);
      setSemitonesRaw(next);
      persist({ semitones: next, capo });
    },
    [persist, capo],
  );
  const setCapo = useCallback(
    (n: number) => {
      const next = clampCapo(n, songCapo);
      setCapoRaw(next);
      persist({ semitones, capo: next });
    },
    [persist, semitones, songCapo],
  );
  const stepSemitones = useCallback((d: 1 | -1) => setSemitones(semitones + d), [setSemitones, semitones]);
  const toggleChords = useCallback(() => setChordsOverride(!showChords), [showChords]);
  const stepFont = useCallback(
    (d: 1 | -1) => setFontOverride(stepFontSize(fontSizeId, d)),
    [fontSizeId],
  );

  return {
    semitones,
    /** Traste más alto seleccionable: 7, o el capo de la canción si lo supera. */
    maxCapo: clampCapo(songCapo, songCapo),
    capo,
    view,
    showChords,
    fontSizeId,
    fontSizePx: fontSizePx(fontSizeId),
    notation: prefs.notation,
    accidentals: prefs.accidentals,
    setSemitones,
    stepSemitones,
    setCapo,
    setView,
    toggleChords,
    stepFont,
  };
}

export type SongViewState = ReturnType<typeof useSongViewState>;
