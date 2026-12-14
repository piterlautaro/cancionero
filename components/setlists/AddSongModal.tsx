"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Modal, Pill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { formatChord } from "@/lib/chords/notation";
import { filterByCategory, filterSongSummaries } from "@/lib/catalog";
import type { Notation } from "@/lib/types";
import type { SetlistSongInfo } from "./SetlistSongRow";

export type AddSongModalProps = {
  open: boolean;
  onClose: () => void;
  /** Nombre del setlist al que se agregan las canciones. */
  setlistName: string;
  /** Catálogo completo. */
  songs: readonly SetlistSongInfo[];
  /** Ids de las canciones que el setlist ya contiene (no se repiten). */
  inListIds: ReadonlySet<string>;
  notation: Notation;
  onAdd: (songId: string) => void;
};

/** Modal «Agregar canción»: filtra el catálogo por nombre y agrega varias seguidas. Sin acceso a stores. */
export function AddSongModal({ open, onClose, setlistName, songs, inListIds, notation, onAdd }: AddSongModalProps) {
  const [query, setQuery] = useState("");
  // `count` cambia en cada alta: así dos canciones con el mismo título también generan un anuncio nuevo.
  const [lastAdded, setLastAdded] = useState<{ title: string; count: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [category, setCategory] = useState<"all" | "adoracion" | "jubilo">("all");
  const results = useMemo(
    () => filterByCategory(filterSongSummaries(songs, query), category),
    [songs, query, category],
  );

  const close = () => {
    setQuery("");
    setCategory("all");
    setLastAdded(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={
        <>
          <span className="block text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            Repertorio
          </span>
          Agregar canción
        </>
      }
      description={`A «${setlistName}»`}
    >
      <div className="px-5 pt-4 pb-5 space-y-3">
        <div>
          <label htmlFor={inputId} className="sr-only">
            Filtrar por nombre
          </label>
          <input
            ref={input}
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por nombre..."
            autoComplete="off"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
          />
        </div>

        <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-2">
          {(
            [
              ["all", "Todas"],
              ["adoracion", "Adoración"],
              ["jubilo", "Júbilo"],
            ] as const
          ).map(([value, label]) => (
            <Pill key={value} active={category === value} onClick={() => setCategory(value)}>
              {label}
            </Pill>
          ))}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {lastAdded ? `«${lastAdded.title}» agregada a la lista${lastAdded.count % 2 === 0 ? "" : "\u200B"}` : ""}
        </p>

        {results.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">No hay canciones con ese filtro.</p>
        ) : (
          <ul className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {results.map((song) => {
              const inList = inListIds.has(song.id);
              return (
                <li key={song.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{song.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {[song.artist, song.key ? `Tono ${formatChord(song.key, notation)}` : null].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {inList ? (
                    <span className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      En la lista
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Agregar «${song.title}»`}
                      onClick={() => {
                        onAdd(song.id);
                        setLastAdded((prev) => ({ title: song.title, count: (prev?.count ?? 0) + 1 }));
                        // El botón pulsado se sustituye por «En la lista»: el foco vuelve al filtro para seguir agregando.
                        input.current?.focus();
                      }}
                      className={cx(
                        "shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer",
                        "bg-amber-500 hover:bg-amber-600 text-slate-900",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500",
                      )}
                    >
                      + Agregar
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
