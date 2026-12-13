"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Modal } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { filterSongSummaries } from "@/lib/catalog";
import { formatChord } from "@/lib/chords/notation";
import type { Notation } from "@/lib/types";

export type LiveDrawerItem = {
  songId: string;
  title: string;
  artist?: string;
  /** Tono de la entrada (notación americana). */
  key?: string;
  current: boolean;
  spontaneous: boolean;
};

export type LiveDrawerCatalogSong = { id: string; title: string; artist?: string; key?: string };

export type LiveDrawerPanelProps = {
  items: readonly LiveDrawerItem[];
  /** Catálogo para buscar canciones espontáneas. */
  catalog: readonly LiveDrawerCatalogSong[];
  notation: Notation;
  query: string;
  onQueryChange: (query: string) => void;
  /** Salta a una canción que ya está en el servicio. */
  onJump: (songId: string) => void;
  /** Agrega una canción del catálogo como espontánea y la abre. */
  onOpenSpontaneous: (songId: string) => void;
  inputRef?: React.Ref<HTMLInputElement>;
  /** Altura máxima de las listas (por defecto la del cajón). */
  listClassName?: string;
};

const ROW =
  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500";

/** Contenido del cajón: buscador de espontáneas y orden del servicio para saltar a cualquier canción. */
export function LiveDrawerPanel({
  items,
  catalog,
  notation,
  query,
  onQueryChange,
  onJump,
  onOpenSpontaneous,
  inputRef,
  listClassName = "max-h-64",
}: LiveDrawerPanelProps) {
  const inputId = useId();
  const searching = query.trim() !== "";
  const results = useMemo(() => filterSongSummaries(catalog, query), [catalog, query]);
  const inService = useMemo(() => new Set(items.map((i) => i.songId)), [items]);
  const keyText = (key?: string) => (key ? formatChord(key, notation) : null);

  return (
    <div className="px-5 pb-5 space-y-3">
      <div>
        <label htmlFor={inputId} className="sr-only">
          Buscar canción espontánea
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Buscar canción espontánea del repertorio..."
          autoComplete="off"
          className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
        />
      </div>

      {searching ? (
        <section aria-label="Resultados">
          <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            Toca para agregar como espontánea y abrir
          </h3>
          {results.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No hay canciones que coincidan con «{query.trim()}».
            </p>
          ) : (
            <ul className={cx(listClassName, "overflow-y-auto space-y-1")}>
              {results.map((song) => {
                const already = inService.has(song.id);
                return (
                  <li key={song.id}>
                    <button
                      type="button"
                      onClick={() => (already ? onJump(song.id) : onOpenSpontaneous(song.id))}
                      className={cx(ROW, "border border-slate-200 dark:border-slate-800 hover:border-amber-500 hover:bg-amber-500/5")}
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">{song.title}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                          {[song.artist, keyText(song.key) && `Tono ${keyText(song.key)}`, already ? "Ya en el servicio" : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <span className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500 text-slate-900">
                        Abrir
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <section aria-label="Orden en el servicio">
          <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Orden en el servicio
          </h3>
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Todavía no hay canciones. Busca una arriba para abrirla ahora.
            </p>
          ) : (
            <ol className={cx(listClassName, "overflow-y-auto space-y-1")}>
              {items.map((item, i) => (
                <li key={item.songId}>
                  <button
                    type="button"
                    aria-current={item.current ? "true" : undefined}
                    onClick={() => onJump(item.songId)}
                    className={cx(
                      ROW,
                      "border",
                      item.current
                        ? "bg-amber-500/15 border-amber-500/40"
                        : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800",
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 shrink-0 text-xs font-mono font-bold text-slate-500 dark:text-slate-400">{i + 1}.</span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.title}</span>
                          {item.spontaneous && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-purple-500/15 text-purple-700 dark:text-purple-300">
                              Espontánea
                            </span>
                          )}
                        </span>
                        {item.artist && (
                          <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">{item.artist}</span>
                        )}
                      </span>
                    </span>
                    {keyText(item.key) && (
                      <span className="shrink-0 px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-amber-700 dark:text-amber-400">
                        {keyText(item.key)}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </div>
  );
}

export type LiveDrawerProps = Omit<LiveDrawerPanelProps, "query" | "onQueryChange" | "inputRef" | "listClassName"> & {
  open: boolean;
  onClose: () => void;
  setlistName: string;
  /** Ancla el índice a la izquierda. Si se omite no se ofrece el botón. Solo se muestra en tablet y escritorio. */
  onPin?: () => void;
};

/** Cajón del Modo Atril: salto directo a cualquier canción del servicio y canciones espontáneas del catálogo. */
export function LiveDrawer({ open, onClose, setlistName, onPin, onJump, onOpenSpontaneous, ...panel }: LiveDrawerProps) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  // Al abrir, el foco va al buscador (el cajón se usa para escribir enseguida), no al botón de cerrar.
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  const finish = (action?: () => void) => {
    setQuery("");
    action?.();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => finish()}
      title={
        <>
          <span className="block text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            En vivo · Setlist activo
          </span>
          {setlistName}
        </>
      }
    >
      {onPin && (
        <div className="hidden md:flex justify-end px-5 pb-2">
          <button
            type="button"
            onClick={() => finish(onPin)}
            title="Anclar el índice a la izquierda sin tapar la letra"
            className="cursor-pointer px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
          >
            Mover a la izquierda
          </button>
        </div>
      )}
      <LiveDrawerPanel
        {...panel}
        inputRef={input}
        query={query}
        onQueryChange={setQuery}
        onJump={(songId) => finish(() => onJump(songId))}
        onOpenSpontaneous={(songId) => finish(() => onOpenSpontaneous(songId))}
      />
    </Modal>
  );
}
