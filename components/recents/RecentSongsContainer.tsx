"use client";

import { useMemo } from "react";
import { usePreferences } from "@/lib/stores/preferences";
import { useRecentSongs } from "@/lib/stores/recent-songs";
import { useSongSettings } from "@/lib/stores/song-settings";
import type { Song } from "@/lib/types";
import { RecentSongs } from "./RecentSongs";
import { resolveRecents } from "./resolve";

/** Contenedor: lee los recientes del store; no renderiza nada si no hay ninguno válido. */
export function RecentSongsContainer({ songs }: { songs: Song[] }) {
  const [recents] = useRecentSongs();
  const settings = useSongSettings();
  const [{ notation, accidentals }] = usePreferences();
  const items = useMemo(
    () => resolveRecents(recents, songs, { settings, notation, accidentals }),
    [recents, songs, settings, notation, accidentals],
  );
  return <RecentSongs items={items} />;
}
