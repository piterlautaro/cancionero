"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { filterSongs, type CatalogPill } from "@/lib/catalog";
import type { Song } from "@/lib/types";
import { CatalogSearch } from "./CatalogSearch";
import { isFiltered } from "./pills";

/**
 * Contenedor de Explorar: guarda texto y píldora, filtra con `lib/catalog` y
 * muestra el contador y el estado vacío. La lista alfabética llega en P-B2.
 */
export function CatalogExplorer({ songs }: { songs: Song[] }) {
  const [query, setQuery] = useState("");
  const [pill, setPill] = useState<CatalogPill>("all");

  const results = useMemo(() => filterSongs(songs, { query, pill }), [songs, query, pill]);

  const reset = () => {
    setQuery("");
    setPill("all");
  };

  return (
    <div className="space-y-6">
      <CatalogSearch query={query} pill={pill} onQueryChange={setQuery} onPillChange={setPill} />

      <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500" aria-live="polite">
        {isFiltered(query, pill) ? "Resultados" : "Repertorio completo"} ({results.length})
      </p>

      {results.length === 0 && (
        <div className="py-12 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">No encontramos canciones</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Prueba buscando por otra palabra del coro o limpiando los filtros.
            </p>
          </div>
          <Button onClick={reset}>Mostrar todas</Button>
        </div>
      )}
    </div>
  );
}
