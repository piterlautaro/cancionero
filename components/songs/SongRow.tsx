import Link from "next/link";
import type { Song } from "@/lib/types";
import { IconButton } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { FavoriteButton } from "./FavoriteButton";
import { songHref } from "./format";
import { SongTags } from "./SongTags";

export type SongRowProps = {
  song: Song;
  /** Tono a mostrar; por defecto el tono original de la canción. */
  displayKey?: string;
  /** Traste del capo elegido; si es mayor que 0 se indica junto al tono. */
  capo?: number;
  /** Es favorita. Con `onToggleFavorite` se muestra el botón de estrella; sin él, solo la estrella fija si lo es. */
  favorite?: boolean;
  /** Si se pasa, aparece el botón de estrella para marcar y desmarcar la favorita. */
  onToggleFavorite?: (song: Song) => void;
  /** Si se pasa, aparece el botón «+»; el contenedor decide qué hacer. */
  onAdd?: (song: Song) => void;
  /** Etiqueta accesible del botón «+». */
  addLabel?: string;
  /** Máximo de tags visibles (0 los oculta). */
  maxTags?: number;
  className?: string;
};

/** Fila de canción para listas (catálogo, setlist). Sin estado: datos y callbacks por props. */
export function SongRow({
  song,
  displayKey,
  capo = 0,
  favorite = false,
  onToggleFavorite,
  onAdd,
  addLabel = "Agregar a un setlist",
  maxTags = 2,
  className,
}: SongRowProps) {
  const key = displayKey ?? song.key;
  return (
    <div
      className={cx(
        "flex items-center justify-between gap-3 p-3.5 sm:px-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors",
        className,
      )}
    >
      {onToggleFavorite ? (
        <FavoriteButton title={song.title} favorite={favorite} onToggle={() => onToggleFavorite(song)} className="-ml-2" />
      ) : null}
      <Link
        href={songHref(song.id)}
        className="flex-1 min-w-0 flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
      >
        {favorite && !onToggleFavorite ? (
          <span className="text-amber-500 shrink-0" role="img" aria-label="En favoritas">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100 truncate">
            {song.title}
          </h3>
          {song.artist ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{song.artist}</p>
          ) : null}
          <SongTags tags={song.tags} max={maxTags} className="mt-1" />
        </div>
      </Link>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {song.tempo ? (
          <span className="hidden sm:inline-block text-xs text-slate-500 dark:text-slate-400 font-mono">
            {song.tempo} BPM
          </span>
        ) : null}
        {key ? (
          <span
            className="w-10 text-center py-1 rounded-lg text-xs font-mono font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            title={`Tono ${key}`}
          >
            {key}
          </span>
        ) : null}
        {capo > 0 ? (
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400" title={`Capo en el traste ${capo}`}>
            Capo {capo}
          </span>
        ) : null}
        {onAdd ? (
          <IconButton
            aria-label={`${addLabel}: ${song.title}`}
            title={addLabel}
            onClick={() => onAdd(song)}
            className="w-9 h-9 flex items-center justify-center border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-amber-500 hover:border-amber-500 hover:text-slate-900 dark:hover:bg-amber-500 dark:hover:border-amber-500 dark:hover:text-slate-900"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </IconButton>
        ) : null}
      </div>
    </div>
  );
}
