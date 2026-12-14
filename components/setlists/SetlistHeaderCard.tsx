import Link from "next/link";
import { Button, Card, IconButton } from "@/components/ui";
import { songCountLabel } from "@/lib/setlist-format";

export type SetlistHeaderCardProps = {
  name: string;
  songCount: number;
  /** Es el setlist activo del Modo Atril. */
  active: boolean;
  onActivate: () => void;
  onDelete: () => void;
  /** Abre el modal de compartir. */
  onShare: () => void;
  /** Destino del botón del Modo Atril. */
  liveHref?: string;
};

/** Cabecera del setlist seleccionado: nombre, estado activo, «Usar como activa», eliminar y Modo Atril. Solo presentación. */
export function SetlistHeaderCard({
  name,
  songCount,
  active,
  onActivate,
  onDelete,
  onShare,
  liveHref = "/live",
}: SetlistHeaderCardProps) {
  return (
    <Card className="sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white break-words">{name}</h2>
          {active && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Lista activa en Atril
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{songCountLabel(songCount)}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {!active && (
          <Button variant="secondary" size="sm" onClick={onActivate}>
            Usar como activa
          </Button>
        )}
        <IconButton
          aria-label={`Compartir setlist: ${name}`}
          title="Compartir este setlist"
          onClick={onShare}
          aria-haspopup="dialog"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
            />
          </svg>
        </IconButton>
        <IconButton
          aria-label={`Eliminar setlist: ${name}`}
          title="Eliminar este setlist"
          onClick={onDelete}
          aria-haspopup="dialog"
          className="hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </IconButton>
        <Link
          href={liveHref}
          // Abrir el Modo Atril desde una lista la deja como activa: el atril abre justo esa lista.
          onClick={() => {
            if (!active) onActivate();
          }}
          className="px-4 py-2 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-slate-900 shadow-sm shadow-amber-500/20 flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Abrir Modo Atril
        </Link>
      </div>
    </Card>
  );
}
