"use client";

import { useState } from "react";
import { AddToSetlistModal } from "@/components/setlists";
import { IconButton } from "@/components/ui";
import { addSong, removeEntry, setlistIdsWithSong } from "@/lib/setlists";
import { shiftedKey } from "@/lib/song-view";
import { useSetlists } from "@/lib/stores/setlists";
import type { Accidentals, Song } from "@/lib/types";

export type SongSetlistActionProps = {
  song: Pick<Song, "id" | "title" | "key">;
  /** Transposición actual: la canción se agrega en el tono que se está viendo. */
  semitones?: number;
  /** Capo actual, que se guarda con la entrada. */
  capo?: number;
  accidentals?: Accidentals;
};

/** Botón «Agregar a un setlist» de la página de canción y su modal (el mismo que usa Explorar). */
export function SongSetlistAction({ song, semitones = 0, capo = 0, accidentals = "sharp" }: SongSetlistActionProps) {
  const [open, setOpen] = useState(false);
  const [{ setlists, activeId }, actions] = useSetlists();
  // Tono de la entrada: el que se está viendo (original transpuesto), no el escrito en el archivo.
  const key = shiftedKey(song.key, semitones, accidentals);

  return (
    <>
      <IconButton
        aria-label={`Agregar a un setlist: ${song.title}`}
        title="Agregar a un setlist"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="w-9 h-9 flex items-center justify-center border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-amber-500 hover:border-amber-500 hover:text-slate-900 dark:hover:bg-amber-500 dark:hover:border-amber-500 dark:hover:text-slate-900"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </IconButton>
      <AddToSetlistModal
        open={open}
        onClose={() => setOpen(false)}
        songTitle={song.title}
        songKey={song.key}
        setlists={setlists}
        checkedIds={setlistIdsWithSong(setlists, song.id)}
        activeId={activeId}
        onToggle={(id, checked) =>
          actions.update(id, (l) => (checked ? addSong(l, song.id, key, capo) : removeEntry(l, song.id)))
        }
        onCreate={(name) => actions.createWithSong(name, song.id, key, capo)}
      />
    </>
  );
}
