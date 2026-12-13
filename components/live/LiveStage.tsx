"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { SongViewBar, useRecommendedCapos, useSongViewState } from "@/components/song";
import { Button } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import {
  liveCurrentIndex,
  liveEffectiveId,
  liveEntries,
  liveIsSpontaneous,
  liveKeyLabel,
  liveNeighbors,
  liveProgressLabel,
  liveSemitones,
} from "@/lib/live";
import type { SetlistEntry } from "@/lib/types";
import { formatChord } from "@/lib/chords/notation";
import { useSidebarPinned } from "@/lib/stores/live-sidebar";
import { getActiveSetlist, useSetlists } from "@/lib/stores/setlists";
import { LiveDrawer, type LiveDrawerCatalogSong } from "./LiveDrawer";
import { LiveMinimalHeader } from "./LiveMinimalHeader";
import { LiveSidebar } from "./LiveSidebar";
import { LiveMessage, LiveSongView } from "./LiveSongView";
import { useLiveSong } from "./useLiveSong";
import { useWakeLock } from "./useWakeLock";

const NO_SONG = { key: undefined, sections: [] };
const NO_EXTRAS: SetlistEntry[] = [];
const noopSubscribe = () => () => {};
/** `false` en el servidor y en el primer render del cliente: evita mostrar «sin setlist» antes de leer localStorage. */
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

function isEditable(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

/**
 * Modo Atril: muestra la canción actual del setlist activo, permite pasar a la anterior o a la siguiente, saltar a
 * cualquiera desde el cajón y abrir canciones espontáneas del catálogo. Las espontáneas viven solo en esta sesión:
 * no modifican el setlist guardado.
 */
export function LiveStage({ songs = [] }: { songs?: readonly LiveDrawerCatalogSong[] }) {
  const hydrated = useHydrated();
  const [state] = useSetlists();
  const active = getActiveSetlist(state);
  // Espontáneas de la sesión y cajón. Pertenecen al setlist activo: al cambiar de setlist (p. ej. desde otra
  // pestaña) se descartan —no reaparecen si se vuelve al anterior— y el cajón se cierra, se ajusta durante el render.
  const [spontaneous, setSpontaneous] = useState<SetlistEntry[]>(NO_EXTRAS);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pinned, setPinned] = useSidebarPinned();
  // En el Modo Atril la pantalla se mantiene encendida por defecto (es para tocar en vivo); el botón del encabezado lo apaga.
  const [keepAwake, setKeepAwake] = useState(true);
  const wake = useWakeLock(keepAwake);
  const activeId = active?.id ?? null;
  const [trackedActiveId, setTrackedActiveId] = useState(activeId);
  if (trackedActiveId !== activeId) {
    setTrackedActiveId(activeId);
    setSpontaneous(NO_EXTRAS);
    setDrawerOpen(false);
  }
  const entries = useMemo(() => liveEntries(active?.entries ?? [], spontaneous), [active, spontaneous]);
  const catalogById = useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);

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
  const keyLabel = ready ? liveKeyLabel(ready.song, ready.entry, v.semitones, v.accidentals) : undefined;
  const recommendedCapos = useRecommendedCapos(ready?.song ?? NO_SONG, v.semitones);

  const openSpontaneous = (songId: string) => {
    if (!active) return;
    if (!entries.some((e) => e.songId === songId)) {
      const entry = { songId, key: catalogById.get(songId)?.key ?? "", capo: 0 };
      setSpontaneous([...spontaneous, entry]);
    }
    setCurrentId(songId);
  };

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
      if (drawerOpen || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isEditable(e.target)) return;
      if (e.key === "ArrowLeft" && goPrev) goPrev();
      else if (e.key === "ArrowRight" && goNext) goNext();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const panelItems = entries.map((e) => ({
    songId: e.songId,
    title: catalogById.get(e.songId)?.title ?? e.songId,
    artist: catalogById.get(e.songId)?.artist,
    key: e.key || catalogById.get(e.songId)?.key,
    current: e.songId === entry?.songId,
    spontaneous: active ? liveIsSpontaneous(active.entries, e.songId) : false,
  }));
  const showSidebar = pinned && hydrated && active !== null;

  const progressLabel =
    active && entry
      ? liveProgressLabel(index, entries.length, active.name, liveIsSpontaneous(active.entries, entry.songId))
      : undefined;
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
        keyLabel={keyLabel}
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
        onOpenList={active ? () => setDrawerOpen(true) : undefined}
        wakeLock={
          wake.supported
            ? { pressed: keepAwake, active: wake.active, failed: wake.failed, onToggle: () => setKeepAwake((k) => !k) }
            : undefined
        }
      />
      {active && (
        <LiveDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          setlistName={active.name}
          catalog={songs}
          notation={v.notation}
          items={panelItems}
          onJump={setCurrentId}
          onOpenSpontaneous={openSpontaneous}
          onPin={() => setPinned(true)}
        />
      )}
      {/* Anclado, el índice ocupa una columna a la izquierda en tablet y escritorio; en móvil no se muestra. */}
      <div className={cx("mx-auto px-4 pt-5", showSidebar ? "max-w-3xl md:max-w-6xl" : "max-w-3xl")}>
        <div className={cx(showSidebar && "md:flex md:items-start md:gap-6")}>
          {showSidebar && active && (
            <LiveSidebar
              className="hidden md:block md:w-72 lg:w-80 shrink-0 md:sticky md:top-20"
              setlistName={active.name}
              catalog={songs}
              notation={v.notation}
              items={panelItems}
              onJump={setCurrentId}
              onOpenSpontaneous={openSpontaneous}
              onUnpin={() => setPinned(false)}
            />
          )}
          <main className={cx(showSidebar && "flex-1 min-w-0")}>{body}</main>
        </div>
      </div>
      {ready && (
        // La barra es `fixed`; dentro de una región, el contenido del Modo Atril queda siempre en un landmark.
        <div role="region" aria-label="Controles de lectura">
          <SongViewBar
            semitones={v.semitones}
            capo={v.capo}
            maxCapo={v.maxCapo}
            view={v.view}
            showChords={v.showChords}
            fontSizeId={v.fontSizeId}
            keyLabel={keyLabel ? formatChord(keyLabel, v.notation) : null}
            recommendedCapos={recommendedCapos}
            onStepSemitones={v.stepSemitones}
            onCapoChange={v.setCapo}
            onViewChange={v.setView}
            onToggleChords={v.toggleChords}
            onStepFont={v.stepFont}
            bottomClass="bottom-3"
          />
        </div>
      )}
    </>
  );
}
