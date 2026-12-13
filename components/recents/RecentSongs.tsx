import { SongCard } from "@/components/songs";
import type { RecentItem } from "./resolve";

export type RecentSongsProps = {
  items: readonly RecentItem[];
  /** Máximo de tarjetas visibles. */
  limit?: number;
};

/** Acceso rápido a las últimas canciones abiertas con su último tono. Solo presentación. */
export function RecentSongs({ items, limit = 4 }: RecentSongsProps) {
  const visible = items.slice(0, limit);
  if (visible.length === 0) return null;
  return (
    <section aria-labelledby="recents-heading" className="space-y-3">
      <h2
        id="recents-heading"
        className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Recientes (Último tono usado)</span>
      </h2>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {visible.map(({ song, key, semitones }) => (
          <li key={song.id} className="flex">
            <SongCard song={song} displayKey={key} semitones={semitones} className="w-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}
