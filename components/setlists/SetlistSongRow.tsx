import Link from "next/link";
import { IconButton } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { songHref } from "@/components/songs/format";
import { SongTags } from "@/components/songs/SongTags";
import { normalize } from "@/lib/catalog";
import { formatChord } from "@/lib/chords/notation";
import { isTransposedKey, keySelect } from "@/lib/setlist-keys";
import type { Accidentals, Notation } from "@/lib/types";

/** Datos de la canción que muestra la fila (los aporta el servidor; el setlist solo guarda el id). */
export type SetlistSongInfo = { id: string; title: string; artist?: string; key?: string; tempo?: number; tags?: readonly string[] };

export type SetlistSongRowProps = {
  /** Posición en la lista, desde 1. */
  position: number;
  total: number;
  songId: string;
  /** `null` si la canción ya no existe en el catálogo. */
  song: SetlistSongInfo | null;
  /** Tono guardado en la entrada (notación americana). */
  entryKey: string;
  capo: number;
  notation: Notation;
  accidentals: Accidentals;
  onMove: (songId: string, dir: -1 | 1) => void;
  onKeyChange: (songId: string, key: string) => void;
  onRemove: (songId: string) => void;
};

/** Solo los tags de categoría (adoración / júbilo) salen como chip en las listas. */
function categoryTags(tags: readonly string[] = []): string[] {
  return tags.filter((t) => ["adoracion", "jubilo"].includes(normalize(t)));
}

const ARROW = "p-1 rounded disabled:opacity-25 disabled:pointer-events-none";

/** Fila de una canción dentro de un setlist: orden, enlace, selector de tono y quitar. Solo presentación. */
export function SetlistSongRow({
  position,
  total,
  songId,
  song,
  entryKey,
  capo,
  notation,
  accidentals,
  onMove,
  onKeyChange,
  onRemove,
}: SetlistSongRowProps) {
  const title = song?.title ?? songId;
  const select = keySelect(song?.key, entryKey, accidentals);
  const transposed = isTransposedKey(entryKey, song?.key);

  return (
    <li
      data-song-id={songId}
      className="p-3.5 sm:px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex flex-col items-center gap-0.5 shrink-0">
          <IconButton
            data-action="up"
            aria-label={`Subir «${title}» una posición`}
            title="Subir posición"
            disabled={position <= 1}
            onClick={() => onMove(songId, -1)}
            className={ARROW}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
            </svg>
          </IconButton>
          <span className="text-xs font-mono font-bold text-slate-400" aria-hidden="true">
            {position}
          </span>
          <IconButton
            data-action="down"
            aria-label={`Bajar «${title}» una posición`}
            title="Bajar posición"
            disabled={position >= total}
            onClick={() => onMove(songId, 1)}
            className={ARROW}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </IconButton>
        </div>

        {song ? (
          <Link
            href={songHref(song.id)}
            className="min-w-0 group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
          >
            <h3 className="font-semibold text-sm sm:text-base text-slate-900 dark:text-slate-100 truncate group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
              {song.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {[song.artist, song.tempo ? `${song.tempo} BPM` : null].filter(Boolean).join(" · ")}
              {transposed && song.key ? (
                <span className="ml-1 text-amber-700 dark:text-amber-400 font-medium">
                  (Orig: {formatChord(song.key, notation)})
                </span>
              ) : null}
              {capo > 0 ? <span className="ml-1 font-mono">Capo {capo}</span> : null}
            </p>
            <SongTags tags={categoryTags(song.tags)} className="mt-1" />
          </Link>
        ) : (
          <div className="min-w-0">
            <h3 className="font-semibold text-sm sm:text-base text-slate-500 dark:text-slate-400 truncate">{songId}</h3>
            <p className="text-xs text-rose-600 dark:text-rose-400">Esta canción ya no está en el repertorio</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {select && (
          <div className="flex items-center gap-1.5">
            <span className="hidden sm:inline text-[11px] font-medium text-slate-500 dark:text-slate-400">Tono:</span>
            <select
              aria-label={`Tonalidad para ${title}`}
              value={select.value}
              onChange={(e) => onKeyChange(songId, e.target.value)}
              className={cx(
                "px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold border",
                "focus-visible:outline-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500",
                transposed
                  ? "bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300"
                  : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200",
              )}
            >
              {select.options.map((o) => (
                <option key={o} value={o}>
                  {formatChord(o, notation)}
                </option>
              ))}
            </select>
          </div>
        )}
        <IconButton
          data-action="remove"
          aria-label={`Quitar «${title}» de esta lista`}
          title="Quitar de esta lista"
          onClick={() => onRemove(songId)}
          className="hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </IconButton>
      </div>
    </li>
  );
}
