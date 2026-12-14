import Link from "next/link";
import type { ReactNode } from "react";
import { formatSemitones } from "@/lib/song-view";
import type { Song } from "@/lib/types";

export type SongHeaderBarProps = {
  song: Pick<Song, "title" | "artist" | "tempo" | "key">;
  /** Destino del botón Volver. */
  backHref?: string;
  /** Tono con el que se toca (ya transpuesto y en la notación elegida). Por defecto, el de la canción. */
  keyLabel?: string | null;
  /** Semitonos de transposición; si no es 0, el título muestra el tono original y el desplazamiento. */
  semitones?: number;
  /** Traste del capo; si es mayor que 0, el título lo indica. */
  capo?: number;
  /** Acciones rápidas a la derecha (las agregan ítems posteriores). */
  actions?: ReactNode;
};

/** Barra superior contextual: botón Volver, título y datos básicos de la canción. Solo presentación. */
export function SongHeaderBar({ song, backHref = "/", keyLabel, semitones = 0, capo = 0, actions }: SongHeaderBarProps) {
  const key = keyLabel === undefined ? song.key : keyLabel;
  const transposed = semitones !== 0 && song.key && key && key !== song.key;
  const meta = [
    song.artist,
    key ? (transposed ? `Tono ${key} (original ${song.key}, ${formatSemitones(semitones)})` : `Tono ${key}`) : null,
    capo > 0 ? `Capo en el traste ${capo}` : null,
    song.tempo ? `${song.tempo} BPM` : null,
  ].filter((m): m is string => Boolean(m));

  return (
    <header className="sticky top-0 z-30 -mx-4 px-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={backHref}
            title="Volver al cancionero"
            aria-label="Volver al cancionero"
            className="p-2 -ml-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="min-w-0">
            <h1 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate leading-tight">
              {song.title}
            </h1>
            {meta.length > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{meta.join(" · ")}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex items-center gap-1.5 shrink-0">{actions}</div>}
      </div>
    </header>
  );
}
