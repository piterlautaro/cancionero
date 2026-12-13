"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui";
import { liveCurrentIndex, liveEffectiveId, liveNeighbors, liveProgressLabel, liveSemitones } from "@/lib/live";
import { chordsVisibleByDefault, fontSizePx } from "@/lib/reading-preferences";
import { getActiveSetlist, useSetlists } from "@/lib/stores/setlists";
import { usePreferences } from "@/lib/stores/preferences";
import { LiveMinimalHeader } from "./LiveMinimalHeader";
import { LiveMessage, LiveSongView } from "./LiveSongView";
import { useLiveSong } from "./useLiveSong";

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
  const [prefs] = usePreferences();
  const active = getActiveSetlist(state);
  const entries = active?.entries ?? [];

  // La posición se recuerda por id de canción: si el setlist cambia (otra pestaña) se sigue en la misma canción.
  const [currentId, setCurrentId] = useState<string | null>(null);
  const index = liveCurrentIndex(entries, currentId);
  const entry = index >= 0 ? entries[index] : null;
  const { prev, next } = liveNeighbors(entries, index);
  const { state: song, retry } = useLiveSong(entry?.songId ?? null, [prev, next]);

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
  } else if (song.status === "ready") {
    body = (
      <LiveSongView
        song={song.song}
        keyLabel={entry.key || song.song.key}
        capo={entry.capo}
        semitones={liveSemitones(song.song, entry)}
        notation={prefs.notation}
        accidentals={prefs.accidentals}
        showChords={chordsVisibleByDefault(prefs.role)}
        fontSizePx={fontSizePx(prefs.baseFontSize)}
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
    </>
  );
}
