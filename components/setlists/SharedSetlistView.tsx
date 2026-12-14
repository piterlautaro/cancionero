"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { songHref } from "@/components/songs/format";
import { songCountLabel } from "@/lib/setlist-format";
import type { SharedSetlist } from "@/lib/setlist-share";
import { useSetlists } from "@/lib/stores/setlists";
import type { SetlistSongInfo } from "./SetlistSongRow";

export type SharedSetlistViewProps = {
  shared: SharedSetlist;
  /** Canciones del catálogo que existen (las del enlace que ya no existan se omiten). */
  songs: readonly SetlistSongInfo[];
};

/** Vista de un setlist recibido por enlace: lista de solo lectura y botón para guardarla en «Mis listas». */
export function SharedSetlistView({ shared, songs }: SharedSetlistViewProps) {
  const [, actions] = useSetlists();
  const [saved, setSaved] = useState(false);
  const byId = new Map(songs.map((s) => [s.id, s]));
  const found = shared.songIds.filter((id) => byId.has(id));
  const missing = shared.songIds.length - found.length;

  return (
    <div className="space-y-6">
      <Card className="sm:p-5 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">Setlist compartido</p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white break-words">{shared.name}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">{songCountLabel(found.length)}</p>
        </div>
        {saved ? (
          <div role="status" className="space-y-3">
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Setlist guardado en tus listas.</p>
            <Link
              href="/setlists"
              className="inline-flex w-full sm:w-auto items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-slate-900"
            >
              Ir a mis setlists
            </Link>
          </div>
        ) : (
          <Button
            className="w-full sm:w-auto py-3"
            disabled={found.length === 0}
            onClick={() => {
              // Tono y capo son ajuste personal: cada canción nace en su tono original y sin capo.
              actions.importShared(
                shared.name,
                found.map((songId) => ({ songId, key: byId.get(songId)?.key ?? "", capo: 0 })),
              );
              setSaved(true);
            }}
          >
            Guardar setlist
          </Button>
        )}
        {missing > 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {missing === 1
              ? "1 canción del enlace ya no existe en el catálogo y se omitió."
              : `${missing} canciones del enlace ya no existen en el catálogo y se omitieron.`}
          </p>
        )}
      </Card>

      <ol className="space-y-2" aria-label={`Canciones de ${shared.name}`}>
        {found.map((id, i) => {
          const song = byId.get(id)!;
          return (
            <li key={id}>
              <Card className="flex items-center gap-3 py-3">
                <span className="w-6 text-center text-sm font-semibold text-slate-400" aria-hidden="true">
                  {i + 1}
                </span>
                <Link href={songHref(song.id)} className="min-w-0 flex-1 hover:underline">
                  <span className="block font-semibold text-slate-900 dark:text-white truncate">{song.title}</span>
                  {song.artist && (
                    <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">{song.artist}</span>
                  )}
                </Link>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
