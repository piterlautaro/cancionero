"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { songCountLabel } from "@/lib/setlist-format";
import { useSetlists } from "@/lib/stores/setlists";
import { CreateSetlistModal } from "./CreateSetlistModal";
import { SetlistTabs, setlistTabId } from "./SetlistTabs";

const PANEL_ID = "setlist-panel";

/** Contenedor de `/setlists`: cabecera, pestañas y alta de listas. El detalle de la lista seleccionada va en el panel. */
export function SetlistManager() {
  const [{ setlists, activeId, selectedId }, actions] = useSetlists();
  const [creating, setCreating] = useState(false);
  const selected = setlists.find((s) => s.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <section aria-label="Mis listas de servicio" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Setlists</h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Organiza el orden y el tono de cada canción para el servicio
            </p>
          </div>
          <Button onClick={() => setCreating(true)} className="shrink-0" aria-haspopup="dialog">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Nueva lista
          </Button>
        </div>

        {setlists.length > 0 && (
          <SetlistTabs
            items={setlists.map((s) => ({ id: s.id, name: s.name, count: s.entries.length }))}
            selectedId={selectedId}
            activeId={activeId}
            onSelect={actions.select}
            panelId={PANEL_ID}
          />
        )}
      </section>

      {selected ? (
        <section
          id={PANEL_ID}
          role="tabpanel"
          aria-labelledby={setlistTabId(selected.id)}
          className="text-sm text-slate-500 dark:text-slate-400"
        >
          {songCountLabel(selected.entries.length)}
        </section>
      ) : (
        <div className="py-12 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">Aún no tienes setlists</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Crea el primero para ordenar las canciones del servicio.
            </p>
          </div>
          <Button onClick={() => setCreating(true)}>Crear mi primer setlist</Button>
        </div>
      )}

      <CreateSetlistModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={(name, makeActive) => {
          actions.create(name, makeActive);
          setCreating(false);
        }}
      />
    </div>
  );
}
