"use client";

import { useRef, type KeyboardEvent } from "react";
import { cx } from "@/components/ui/cx";
import { tabIdForKey } from "./tabs-nav";

export type SetlistTabItem = { id: string; name: string; count: number };

export type SetlistTabsProps = {
  items: readonly SetlistTabItem[];
  selectedId: string | null;
  /** Setlist activo en el Modo Atril: se marca con un punto. */
  activeId?: string | null;
  onSelect: (id: string) => void;
  /** Id del panel que controlan las pestañas (`aria-controls` de la seleccionada). */
  panelId: string;
  className?: string;
};

export const setlistTabId = (id: string) => `setlist-tab-${id}`;

/** Carrusel de pestañas de setlists (tablist accesible con flechas, Inicio y Fin). Solo presentación. */
export function SetlistTabs({ items, selectedId, activeId = null, onSelect, panelId, className }: SetlistTabsProps) {
  const refs = useRef(new Map<string, HTMLButtonElement>());
  // Sin selección válida la primera pestaña es la que entra con Tab.
  const tabbableId = items.some((i) => i.id === selectedId) ? selectedId : (items[0]?.id ?? null);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const next = tabIdForKey(
      items.map((i) => i.id),
      id,
      e.key,
    );
    if (next === null) return;
    e.preventDefault();
    onSelect(next);
    refs.current.get(next)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Mis listas de servicio"
      className={cx("flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1", className)}
    >
      {items.map((item) => {
        const selected = item.id === selectedId;
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              if (el) refs.current.set(item.id, el);
              else refs.current.delete(item.id);
            }}
            type="button"
            role="tab"
            id={setlistTabId(item.id)}
            aria-selected={selected}
            aria-controls={selected ? panelId : undefined}
            tabIndex={item.id === tabbableId ? 0 : -1}
            onClick={() => onSelect(item.id)}
            onKeyDown={(e) => onKeyDown(e, item.id)}
            className={cx(
              "shrink-0 px-4 py-2 rounded-xl text-sm transition-all flex items-center gap-2 cursor-pointer",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500",
              selected
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold shadow-xs"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 font-medium",
            )}
          >
            {active && (
              <>
                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="sr-only">Activa: </span>
              </>
            )}
            <span>{item.name}</span>
            <span className="text-xs opacity-85 font-mono">({item.count})</span>
          </button>
        );
      })}
    </div>
  );
}
