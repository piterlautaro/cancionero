"use client";

import { useState } from "react";
import { cx } from "@/components/ui/cx";
import { LiveDrawerPanel, type LiveDrawerPanelProps } from "./LiveDrawer";

export type LiveSidebarProps = Omit<LiveDrawerPanelProps, "query" | "onQueryChange" | "inputRef" | "listClassName"> & {
  setlistName: string;
  onUnpin: () => void;
  className?: string;
};

/**
 * Índice del servicio anclado a la izquierda (tablet y escritorio): salto rápido a cualquier canción y búsqueda de
 * espontáneas, con el mismo contenido que el cajón pero siempre visible y sin tapar la letra.
 */
export function LiveSidebar({ setlistName, onUnpin, onJump, onOpenSpontaneous, className, ...panel }: LiveSidebarProps) {
  const [query, setQuery] = useState("");
  // Como en el cajón, al elegir una canción se limpia la búsqueda para volver al orden del servicio.
  const act = (action: (songId: string) => void) => (songId: string) => {
    setQuery("");
    action(songId);
  };

  return (
    <aside
      aria-label="Índice del servicio en vivo"
      className={cx(
        "rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pt-4 shadow-2xs",
        className,
      )}
    >
      <div className="px-5 pb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Índice en vivo
          </span>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">{setlistName}</h2>
        </div>
        <button
          type="button"
          onClick={onUnpin}
          title="Volver a la vista de pantalla completa"
          className="shrink-0 cursor-pointer px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
        >
          Desanclar
        </button>
      </div>
      <LiveDrawerPanel
        {...panel}
        query={query}
        onQueryChange={setQuery}
        onJump={act(onJump)}
        onOpenSpontaneous={act(onOpenSpontaneous)}
        listClassName="max-h-[calc(100vh-18rem)]"
      />
    </aside>
  );
}
