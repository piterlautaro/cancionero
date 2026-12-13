"use client";

import { useEffect } from "react";
import { recordRecentSong } from "@/lib/stores/recent-songs";

/** Registra la canción como reciente al abrirla (con su tono original). No renderiza nada. */
export function SongOpenTracker({ songId, songKey }: { songId: string; songKey: string }) {
  useEffect(() => {
    recordRecentSong(songId, songKey);
  }, [songId, songKey]);
  return null;
}
