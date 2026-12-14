"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { AddToSetlistModal } from "@/components/setlists";
import { filterSongs, type CatalogPill } from "@/lib/catalog";
import { addSong, removeEntry, setlistIdsWithSong } from "@/lib/setlists";
import { shiftedKey } from "@/lib/song-view";
import { useFavorites } from "@/lib/stores/favorites";
import { usePreferences } from "@/lib/stores/preferences";
import { useSongSettings } from "@/lib/stores/song-settings";
import { useSetlists } from "@/lib/stores/setlists";
import type { Song } from "@/lib/types";
import { CatalogList } from "./CatalogList";
import { CatalogSearch } from "./CatalogSearch";
import { isFiltered } from "./pills";

/**
 * Contenedor de Explorar: guarda texto y píldora, filtra con `lib/catalog` y
 * muestra el contador y el estado vacío. Lista A–Z con agregado a setlist.
 */
export function CatalogExplorer({ songs }: { songs: Song[] }) {
  const [query, setQuery] = useState("");
  const [pill, setPill] = useState<CatalogPill>("all");

  const [target, setTarget] = useState<Song | null>(null);
  const [{ setlists, activeId }, actions] = useSetlists();
  const [favorites, favoriteActions] = useFavorites();

  const [prefs] = usePreferences();
  const settings = useSongSettings();

  // Tono con el que se toca cada canción transpuesta (lo guardado en localStorage), para buscar y filtrar por él.
  const keys = useMemo(() => {
    const out: Record<string, string> = {};
    for (const s of songs) {
      const saved = settings[s.id];
      if (saved && s.key) out[s.id] = shiftedKey(s.key, saved.semitones, prefs.accidentals);
    }
    return out;
  }, [songs, settings, prefs.accidentals]);

  const results = useMemo(
    () => filterSongs(songs, { query, pill, favorites, keys }),
    [songs, query, pill, favorites, keys],
  );

  const reset = () => {
    setQuery("");
    setPill("all");
  };

  return (
    <div className="space-y-6">
      <CatalogSearch query={query} pill={pill} onQueryChange={setQuery} onPillChange={setPill} />

      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400" aria-live="polite">
        {isFiltered(query, pill) ? "Resultados" : "Repertorio completo"} ({results.length})
      </p>

      <CatalogList
        songs={results}
        onAdd={setTarget}
        favorites={favorites}
        onToggleFavorite={(song) => favoriteActions.toggle(song.id)}
        settings={settings}
        notation={prefs.notation}
        accidentals={prefs.accidentals}
      />

      {target && (
        <AddToSetlistModal
          open
          onClose={() => setTarget(null)}
          songTitle={target.title}
          songKey={target.key}
          setlists={setlists}
          checkedIds={setlistIdsWithSong(setlists, target.id)}
          activeId={activeId}
          onToggle={(id, checked) =>
            actions.update(id, (l) => (checked ? addSong(l, target.id, target.key ?? "") : removeEntry(l, target.id)))
          }
          onCreate={(name) => actions.createWithSong(name, target.id, target.key ?? "")}
        />
      )}

      {results.length === 0 && (
        <div className="py-12 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800">
          <div>
            {pill === "favoritas" && query === "" ? (
              <>
                <p className="font-semibold text-slate-800 dark:text-slate-200">Aún no tienes favoritas</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Marca una canción con la estrella y aparecerá aquí.
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold text-slate-800 dark:text-slate-200">No encontramos canciones</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Prueba buscando por otra palabra del coro o limpiando los filtros.
                </p>
              </>
            )}
          </div>
          <Button onClick={reset}>Mostrar todas</Button>
        </div>
      )}
    </div>
  );
}
