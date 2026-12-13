"use client";

import { FavoriteButton } from "@/components/songs";
import { useFavorites } from "@/lib/stores/favorites";
import type { Song } from "@/lib/types";

/** Estrella de favorita de la página de canción: lee y escribe el store de favoritas. */
export function SongFavoriteAction({ song }: { song: Pick<Song, "id" | "title"> }) {
  const [favorites, actions] = useFavorites();
  return <FavoriteButton title={song.title} favorite={favorites.has(song.id)} onToggle={() => actions.toggle(song.id)} />;
}
