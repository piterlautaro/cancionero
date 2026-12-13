"use client";

import { useMemo } from "react";
import { getActiveSetlist, useSetlists } from "@/lib/stores/setlists";
import { ActiveSetlistBanner, type ActiveSetlistBannerItem } from "./ActiveSetlistBanner";

export type SongSummary = { id: string; title: string };

/** Contenedor: lee el setlist activo del store y lo muestra; no renderiza nada si no hay. */
export function ActiveSetlistBannerContainer({ songs }: { songs: SongSummary[] }) {
  const [state] = useSetlists();
  const active = getActiveSetlist(state);
  const titles = useMemo(() => new Map(songs.map((s) => [s.id, s.title])), [songs]);
  if (!active) return null;
  const items: ActiveSetlistBannerItem[] = active.entries.map((e) => ({
    songId: e.songId,
    title: titles.get(e.songId) ?? e.songId,
    key: e.key,
  }));
  return <ActiveSetlistBanner name={active.name} items={items} />;
}
