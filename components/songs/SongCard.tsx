import Link from "next/link";
import type { Song } from "@/lib/types";
import { cx } from "@/components/ui/cx";
import { formatShift, songHref } from "./format";
import { SongTags } from "./SongTags";

export type SongCardProps = {
  song: Song;
  /** Tono a mostrar (p. ej. el último usado); por defecto el original. */
  displayKey?: string;
  /** Semitonos respecto al tono original; se muestra como `(+2)`. */
  semitones?: number;
  /** Traste del capo elegido; si es mayor que 0 se indica junto al tono. */
  capo?: number;
  /** Máximo de tags visibles (0 los oculta). */
  maxTags?: number;
  className?: string;
};

/** Tarjeta compacta de canción (recientes). Es un enlace; sin estado. */
export function SongCard({ song, displayKey, semitones, capo = 0, maxTags = 0, className }: SongCardProps) {
  const key = displayKey ?? song.key;
  const shift = formatShift(semitones);
  return (
    <Link
      href={songHref(song.id)}
      className={cx(
        "group p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/60 transition-all flex flex-col justify-between gap-2 shadow-2xs",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        {key ? (
          <span
            className="px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
            title={shift ? `Tono ${key} (${shift})` : `Tono ${key}`}
          >
            {key}
            {shift ? <span className="text-[10px] opacity-75"> ({shift})</span> : null}
          </span>
        ) : (
          <span />
        )}
        {capo > 0 ? (
          <span className="ml-auto text-[10px] font-mono text-slate-500 dark:text-slate-400" title={`Capo en el traste ${capo}`}>
            Capo {capo}
          </span>
        ) : null}
        <svg className="w-4 h-4 text-slate-400 dark:text-slate-600 group-hover:text-amber-500 transition-colors" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </div>
      <div className="min-w-0">
        <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 line-clamp-1 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
          {song.title}
        </p>
        {song.artist ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{song.artist}</p>
        ) : null}
        <SongTags tags={song.tags} max={maxTags} className="mt-1.5" />
      </div>
    </Link>
  );
}
