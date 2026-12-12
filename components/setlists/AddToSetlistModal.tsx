"use client";

import { useId, useState, type FormEvent } from "react";
import { Button, Modal } from "@/components/ui";
import type { Setlist } from "@/lib/types";
import { normalizeListName, setlistSubtitle } from "@/lib/setlist-format";

export type AddToSetlistModalProps = {
  open: boolean;
  onClose: () => void;
  /** Título de la canción que se agrega. */
  songTitle: string;
  /** Tono original de la canción (opcional). */
  songKey?: string;
  /** Todos los setlists disponibles. */
  setlists: readonly Setlist[];
  /** Ids de los setlists que contienen la canción (casillas marcadas). */
  checkedIds: readonly string[];
  /** Id del setlist activo, para mostrar la marca «Activo». */
  activeId?: string | null;
  /** Se llama al marcar o desmarcar un setlist; el contenedor aplica el cambio. */
  onToggle: (setlistId: string, checked: boolean) => void;
  /** Si se pasa, aparece el campo para crear un setlist nuevo. */
  onCreate?: (name: string) => void;
  /** Texto del botón de cierre. */
  doneLabel?: string;
};

export type AddToSetlistBodyProps = Omit<AddToSetlistModalProps, "open" | "onClose" | "doneLabel" | "songTitle" | "songKey">;

/** Cuerpo del modal (lista de casillas + alta rápida). Exportado para poder probarlo en servidor. */
export function AddToSetlistBody({
  setlists,
  checkedIds,
  activeId = null,
  onToggle,
  onCreate,
}: AddToSetlistBodyProps) {
  const checked = new Set(checkedIds);
  return (
    <div className="space-y-4">
      {setlists.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Aún no tienes setlists.{onCreate ? " Crea el primero abajo." : ""}
        </p>
      ) : (
        <ul className="space-y-2">
          {setlists.map((setlist) => {
            const active = setlist.id === activeId;
            return (
              <li key={setlist.id}>
                <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber-700 dark:has-focus-visible:outline-amber-500">
                  <span className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked.has(setlist.id)}
                      onChange={(e) => onToggle(setlist.id, e.target.checked)}
                      className="w-4 h-4 shrink-0 rounded accent-amber-500 focus-visible:outline-none"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {setlist.name}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {setlistSubtitle(setlist, active)}
                      </span>
                    </span>
                  </span>
                  {active ? (
                    <span className="shrink-0 text-xs font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400">
                      Activo
                    </span>
                  ) : null}
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {onCreate ? <NewSetlistForm onCreate={onCreate} /> : null}
    </div>
  );
}

function NewSetlistForm({ onCreate }: { onCreate: (name: string) => void }) {
  const [draft, setDraft] = useState("");
  const inputId = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = normalizeListName(draft);
    if (!name) return;
    onCreate(name);
    setDraft("");
  };
  return (
    <form
      onSubmit={submit}
      className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
    >
      <label htmlFor={inputId} className="sr-only">
        Nombre de la nueva lista
      </label>
      <input
        id={inputId}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Nueva lista (ej. Domingo PM)..."
        className="flex-1 min-w-0 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
      />
      <Button type="submit" disabled={normalizeListName(draft) === null}>
        Crear
      </Button>
    </form>
  );
}

/**
 * Modal «Agregar a lista», único para Explorar y Canción. No lee stores: el contenedor pasa
 * los setlists, cuáles contienen la canción y los callbacks.
 */
export function AddToSetlistModal({
  open,
  onClose,
  songTitle,
  songKey,
  doneLabel = "Listo",
  ...body
}: AddToSetlistModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <>
          <span className="block text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            Agregar a lista
          </span>
          {songTitle}
        </>
      }
      description={
        songKey ? (
          <>
            Tonalidad original: <span className="font-mono font-bold">{songKey}</span>
          </>
        ) : undefined
      }
      footer={
        <div className="flex justify-end">
          <Button onClick={onClose}>{doneLabel}</Button>
        </div>
      }
    >
      <AddToSetlistBody {...body} />
    </Modal>
  );
}
