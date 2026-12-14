import type { SongSettingsMap } from "@/lib/song-settings";
import { transposedKey } from "@/lib/song-view";
import type { Accidentals, Notation, Song } from "@/lib/types";
import { groupByLetter } from "@/lib/catalog";
import { SongRow } from "@/components/songs";

export type CatalogListProps = {
  songs: readonly Song[];
  /** Si se pasa, cada fila muestra el botón «+». */
  onAdd?: (song: Song) => void;
  /** Ids de las canciones favoritas. */
  favorites?: ReadonlySet<string>;
  /** Si se pasa, cada fila muestra la estrella para marcar y desmarcar la favorita. */
  onToggleFavorite?: (song: Song) => void;
  /** Tono y capo elegidos por canción (id → ajustes); las filas los muestran en lugar del tono original. */
  settings?: SongSettingsMap;
  notation?: Notation;
  accidentals?: Accidentals;
};

/** Lista A–Z agrupada por letra inicial, con la letra pegajosa bajo la barra de navegación. */
export function CatalogList({
  songs,
  onAdd,
  favorites,
  onToggleFavorite,
  settings,
  notation = "american",
  accidentals = "sharp",
}: CatalogListProps) {
  const groups = groupByLetter(songs);
  if (groups.length === 0) return null;
  return (
    <div className="space-y-6">
      {groups.map(({ letter, songs: list }) => (
        <section key={letter} aria-labelledby={`letter-${letter === "#" ? "num" : letter}`} className="space-y-2">
          <div className="sticky top-16 z-10 py-1 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-xs">
            <h2
              id={`letter-${letter === "#" ? "num" : letter}`}
              className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-200/70 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              {letter}
            </h2>
          </div>
          <ul className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden shadow-2xs">
            {list.map((song) => {
              const saved = settings?.[song.id];
              return (
              <li key={song.id}>
                <SongRow
                  song={song}
                  displayKey={saved ? (transposedKey(song.key, saved.semitones, { notation, accidentals }) ?? undefined) : undefined}
                  capo={saved?.capo}
                  favorite={favorites?.has(song.id) ?? false}
                  onToggleFavorite={onToggleFavorite}
                  onAdd={onAdd}
                />
              </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
