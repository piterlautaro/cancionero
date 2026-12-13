import { SearchIcon } from "@/components/icons";
import { Pill } from "@/components/ui";
import type { CatalogPill } from "@/lib/catalog";
import { CATEGORY_PILLS, KEY_PILLS, type PillOption } from "./pills";

export type CatalogSearchProps = {
  query: string;
  pill: CatalogPill;
  onQueryChange: (query: string) => void;
  onPillChange: (pill: CatalogPill) => void;
};

function StarIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-amber-500 fill-amber-500" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

/** Buscador y píldoras de filtro. Presentacional: el estado vive en el contenedor. */
export function CatalogSearch({ query, pill, onQueryChange, onPillChange }: CatalogSearchProps) {
  const renderPill = (opt: PillOption) => (
    <Pill
      key={opt.value}
      mono={opt.mono}
      active={pill === opt.value}
      onClick={() => onPillChange(opt.value)}
    >
      {opt.value === "favoritas" && <StarIcon />}
      {opt.label}
    </Pill>
  );

  return (
    <section aria-label="Búsqueda y filtros" className="space-y-3">
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-amber-500 transition-colors">
          <SearchIcon className="w-5 h-5" />
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-label="Buscar canción"
          placeholder="Buscar canción por título, letra o tonalidad (ej. G, Am)..."
          autoComplete="off"
          className="w-full pl-11 pr-11 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-base placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-all [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query !== "" && (
          <button
            type="button"
            aria-label="Limpiar búsqueda"
            onClick={() => onQueryChange("")}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <span className="p-1 rounded-full bg-slate-100 dark:bg-slate-800">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="group" aria-label="Filtros rápidos">
        {CATEGORY_PILLS.map(renderPill)}
        <span className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0 mx-0.5" aria-hidden="true" />
        {KEY_PILLS.map(renderPill)}
      </div>
    </section>
  );
}
