import type { ReactNode } from "react";
import Link from "next/link";
import { ChordSheet, CompactChordMap } from "@/components/song";
import { formatChord } from "@/lib/chords/notation";
import type { SongViewMode } from "@/lib/song-view";
import type { Accidentals, Notation, Song } from "@/lib/types";

export type LiveSongViewProps = {
  song: Pick<Song, "title" | "artist" | "tempo" | "sections">;
  /** Tono con el que se toca (el de la entrada del setlist), en notación americana. */
  keyLabel?: string;
  capo?: number;
  semitones: number;
  notation: Notation;
  accidentals: Accidentals;
  showChords: boolean;
  fontSizePx: number;
  view?: SongViewMode;
};

/** Canción actual del Modo Atril: datos básicos y la misma hoja de acordes que la página de canción. */
export function LiveSongView({ song, keyLabel, capo = 0, notation, view = "full", showChords, ...sheet }: LiveSongViewProps) {
  const meta = [
    song.artist,
    keyLabel ? `Tono ${formatChord(keyLabel, notation)}` : null,
    capo > 0 ? `Capo ${capo}` : null,
    song.tempo ? `${song.tempo} BPM` : null,
  ].filter((m): m is string => Boolean(m));
  return (
    <>
      <div className="pt-1">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{song.title}</h2>
        {meta.length > 0 && <p className="text-sm text-slate-500 dark:text-slate-400">{meta.join(" · ")}</p>}
      </div>
      {view === "compact" ? (
        <CompactChordMap song={song} notation={notation} capo={capo} {...sheet} className="pb-36 md:pb-28" />
      ) : (
        <ChordSheet song={song} notation={notation} capo={capo} showChords={showChords} {...sheet} className="pb-36 md:pb-28" />
      )}
    </>
  );
}

/** Mensaje centrado para los estados sin canción (cargando, sin setlist, error…). */
export function LiveMessage({ title, children, href, linkLabel, role }: {
  title: string;
  children?: ReactNode;
  href?: string;
  linkLabel?: string;
  role?: "status" | "alert";
}) {
  return (
    <div role={role} className="py-16 text-center space-y-3">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
      {children && <p className="text-sm text-slate-500 dark:text-slate-400">{children}</p>}
      {href && linkLabel && (
        <Link
          href={href}
          className="inline-block px-4 py-2 rounded-xl text-sm font-semibold bg-amber-500 text-slate-900 hover:bg-amber-600 transition-colors"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
