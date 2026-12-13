"use client";

import { useEffect, useRef } from "react";
import type { Accidentals, Notation, SetlistEntry } from "@/lib/types";
import { SetlistSongRow, type SetlistSongInfo } from "./SetlistSongRow";

export type SetlistSongListProps = {
  entries: readonly SetlistEntry[];
  /** Canciones del catálogo por id; una entrada sin canción se muestra como «ya no está». */
  songs: ReadonlyMap<string, SetlistSongInfo>;
  notation: Notation;
  accidentals: Accidentals;
  onMove: (songId: string, dir: -1 | 1) => void;
  onKeyChange: (songId: string, key: string) => void;
  onRemove: (songId: string) => void;
  /** Abre el selector de canciones del catálogo (P-D4). */
  onAddSong: () => void;
  /** Id del botón de la cabecera, para devolverle el foco al cerrar el selector. */
  addButtonId?: string;
};

type PendingFocus = { kind: "move"; songId: string; dir: -1 | 1 } | { kind: "remove"; index: number };

/** Lista ordenada de canciones de un setlist, con su estado vacío. Solo presentación (más el foco tras mover/quitar). */
export function SetlistSongList({
  entries,
  songs,
  notation,
  accidentals,
  onMove,
  onKeyChange,
  onRemove,
  onAddSong,
  addButtonId,
}: SetlistSongListProps) {
  const root = useRef<HTMLElement>(null);
  const pending = useRef<PendingFocus | null>(null);

  // Mover reordena (y puede deshabilitar el botón pulsado) y quitar desmonta la fila: el foco se recoloca en un
  // control de la misma zona para no perderlo.
  useEffect(() => {
    const p = pending.current;
    const el = root.current;
    if (!p || !el) return;
    pending.current = null;
    const rows = Array.from(el.querySelectorAll<HTMLElement>("[data-song-id]"));
    const button = (row: HTMLElement | undefined, action: string) =>
      row?.querySelector<HTMLButtonElement>(`[data-action="${action}"]`) ?? null;
    if (p.kind === "move") {
      const row = rows.find((r) => r.dataset.songId === p.songId);
      const wanted = button(row, p.dir < 0 ? "up" : "down");
      const other = button(row, p.dir < 0 ? "down" : "up");
      (wanted && !wanted.disabled ? wanted : other)?.focus();
    } else {
      const row = rows[Math.min(p.index, rows.length - 1)];
      (button(row, "remove") ?? el.querySelector<HTMLElement>("[data-empty-cta]"))?.focus();
    }
  }, [entries]);

  return (
    <section ref={root} aria-label="Canciones en la lista" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Orden del repertorio
        </span>
        <button
          type="button"
          id={addButtonId}
          aria-haspopup="dialog"
          onClick={onAddSong}
          className="inline-flex items-center gap-1 rounded-lg px-1 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Agregar canción del catálogo
        </button>
      </div>

      {entries.length === 0 ? (
        <div className="py-12 px-4 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800">
          <p className="font-semibold text-slate-800 dark:text-slate-200">Esta lista aún no tiene canciones</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Agrega temas desde el repertorio para armar el orden del ensayo o servicio.
          </p>
          <button
            type="button"
            data-empty-cta
            aria-haspopup="dialog"
            onClick={onAddSong}
            className="inline-flex px-4 py-2 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-slate-900 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
          >
            + Agregar canciones
          </button>
        </div>
      ) : (
        <ol className="space-y-2.5">
          {entries.map((entry, index) => (
            <SetlistSongRow
              key={entry.songId}
              position={index + 1}
              total={entries.length}
              songId={entry.songId}
              song={songs.get(entry.songId) ?? null}
              entryKey={entry.key}
              capo={entry.capo}
              notation={notation}
              accidentals={accidentals}
              onMove={(id, dir) => {
                pending.current = { kind: "move", songId: id, dir };
                onMove(id, dir);
              }}
              onKeyChange={onKeyChange}
              onRemove={(id) => {
                pending.current = { kind: "remove", index };
                onRemove(id);
              }}
            />
          ))}
        </ol>
      )}
    </section>
  );
}
