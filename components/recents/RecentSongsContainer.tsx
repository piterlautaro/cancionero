"use client";

import { useMemo } from "react";
import { useRecentSongs } from "@/lib/stores/recent-songs";
import type { Song } from "@/lib/types";
import { RecentSongs } from "./RecentSongs";
import { resolveRecents } from "./resolve";

/** Contenedor: lee los recientes del store; no renderiza nada si no hay ninguno válido. */
export function RecentSongsContainer({ songs }: { songs: Song[] }) {
  const [recents] = useRecentSongs();
  const items = useMemo(() => resolveRecents(recents, songs), [recents, songs]);
  return <RecentSongs items={items} />;
}
