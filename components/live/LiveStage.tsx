"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { SongViewBar, useRecommendedCapos, useSongViewState } from "@/components/song";
import { Button } from "@/components/ui";
import { liveBaseKey, liveCurrentIndex, liveEffectiveId, liveNeighbors, liveProgressLabel, liveSemitones } from "@/lib/live";
import { shiftedKey, transposedKey } from "@/lib/song-view";
import { getActiveSetlist, useSetlists } from "@/lib/stores/setlists";
import { LiveMinimalHeader } from "./LiveMinimalHeader";
import { LiveMessage, LiveSongView } from "./LiveSongView";
import { useLiveSong } from "./useLiveSong";

const NO_SONG = { key: undefined, sections: [] };
const noopSubscribe = () => () => {};
/** `false` en el servidor y en el primer render del cliente: evita mostrar «sin setlist» antes de leer localStorage. */
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

function isEditable(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

/** Modo Atril: muestra la canción actual del setlist activo y permite pasar a la anterior o a la siguiente. */
export function LiveStage() {
  const hydrated = useHydrated();
  const [state] = useSetlists();
  const active = getActiveSetlist(state);
  const entries = active?.entries ?? [];

  // La posición se recuerda por id de canción: si el setlist cambia (otra pestaña) se sigue en la misma canción.
  const [currentId, setCurrentId] = useState<string | null>(null);
  const index = liveCurrentIndex(entries, currentId);
  const entry = index >= 0 ? entries[index] : null;
  const { prev, next } = liveNeighbors(entries, index);
  const { state: song, retry } = useLiveSong(entry?.songId ?? null, [prev, next]);

  // Estado de lectura de la barra flotante. Transposición y capo parten de los de la entrada del setlist y
  // vuelven a ellos al cambiar de canción; fuente, acordes y vista se mantienen durante todo el servicio.
  const ready = song.status === "ready" && entry ? { song: song.song, entry } : null;
  const v = useSongViewState(
    { capo: entry?.capo },
    { initialSemitones: ready ? liveSemitones(ready.song, ready.entry) : 0, resetKey: ready && active ? `${active.id}\n${ready.entry.songId}` : null },
  );
  const baseKey = ready ? liveBaseKey(ready.song, ready.entry) : undefined;
  const recommendedCapos = useRecommendedCapos(ready?.song ?? NO_SONG, v.semitones);

  const goPrev = prev ? () => setCurrentId(prev) : undefined;
  const goNext = next ? () => setCurrentId(next) : undefined;

  // Al cambiar de canción se vuelve al principio de la hoja.
  const currentSongId = liveEffectiveId(entries, currentId);
  // La canción que se está mostrando (la inicial o una de reserva si la anterior desapareció) pasa a ser la
  // seleccionada por id: así un reordenamiento posterior no cambia la canción en pantalla.
  useEffect(() => {
    if (currentSongId !== null && currentSongId !== currentId) setCurrentId(currentSongId);
  }, [currentSongId, currentId]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentSongId]);

  // Flechas del teclado (o de un pedal Bluetooth) para pasar de canción.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isEditable(e.target)) return;
      if (e.key === "ArrowLeft" && goPrev) goPrev();
      else if (e.key === "ArrowRight" && goNext) goNext();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const progressLabel =
    active && entry ? liveProgressLabel(index, entries.length, active.name) : undefined;
  const title =
    song.status === "ready" ? song.song.title : entry ? (song.status === "missing" ? entry.songId : "Cargando…") : undefined;

  let body;
  if (!hydrated) {
    body = <LiveMessage title="Cargando…" role="status" />;
  } else if (!active) {
    body = (
      <LiveMessage title="No hay un setlist activo" href="/setlists" linkLabel="Ir a Setlists">
        Marca un setlist como activo para tocarlo en vivo.
      </LiveMessage>
    );
  } else if (!entry) {
    body = (
      <LiveMessage title="El setlist está vacío" href="/setlists" linkLabel="Agregar canciones">
        «{active.name}» todavía no tiene canciones.
      </LiveMessage>
    );
  } else if (ready) {
    body = (
      <LiveSongView
        song={ready.song}
        keyLabel={shiftedKey(baseKey, v.semitones, v.accidentals) || undefined}
        capo={v.capo}
        semitones={v.semitones}
        notation={v.notation}
        accidentals={v.accidentals}
        showChords={v.showChords}
        fontSizePx={v.fontSizePx}
        view={v.view}
      />
    );
  } else if (song.status === "missing") {
    body = (
      <LiveMessage title="La canción ya no está en el catálogo" role="alert">
        «{entry.songId}» no existe. Usa Siguiente para continuar con el servicio.
      </LiveMessage>
    );
  } else if (song.status === "error") {
    body = (
      <div role="alert" className="py-16 text-center space-y-3">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">No se pudo cargar la canción</h2>
        <Button onClick={retry}>Reintentar</Button>
      </div>
    );
  } else {
    body = <LiveMessage title="Cargando canción…" role="status" />;
  }

  return (
    <>
      <LiveMinimalHeader
        progressLabel={progressLabel}
        title={title}
        onPrev={goPrev}
        onNext={goNext}
        canPrev={Boolean(goPrev)}
        canNext={Boolean(goNext)}
      />
      <main className="max-w-3xl mx-auto px-4 pt-5">{body}</main>
      {ready && (
        <SongViewBar
          semitones={v.semitones}
          capo={v.capo}
          maxCapo={v.maxCapo}
          view={v.view}
          showChords={v.showChords}
          fontSizeId={v.fontSizeId}
          keyLabel={transposedKey(baseKey, v.semitones, v)}
          recommendedCapos={recommendedCapos}
          onStepSemitones={v.stepSemitones}
          onCapoChange={v.setCapo}
          onViewChange={v.setView}
          onToggleChords={v.toggleChords}
          onStepFont={v.stepFont}
          bottomClass="bottom-3"
        />
      )}
    </>
  );
}
