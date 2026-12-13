"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchSong } from "@/lib/live-songs";
import type { Song } from "@/lib/types";

export type LiveSongState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; song: Song }
  | { status: "missing" }
  | { status: "error" };

type Result = { id: string; attempt: number; state: Exclude<LiveSongState, { status: "idle" | "loading" }> };

/**
 * Carga la canción `songId` y precarga las vecinas (`prefetchIds`) para que pasar de canción sea inmediato.
 * `retry` vuelve a pedirla tras un error de red.
 */
export function useLiveSong(songId: string | null, prefetchIds: readonly (string | null)[] = []) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (songId === null) return;
    let cancelled = false;
    fetchSong(songId).then(
      (song) => !cancelled && setResult({ id: songId, attempt, state: song ? { status: "ready", song } : { status: "missing" } }),
      () => !cancelled && setResult({ id: songId, attempt, state: { status: "error" } }),
    );
    return () => {
      cancelled = true;
    };
  }, [songId, attempt]);

  const prefetchKey = JSON.stringify(prefetchIds.filter((id): id is string => id !== null));
  useEffect(() => {
    for (const id of JSON.parse(prefetchKey) as string[]) fetchSong(id).catch(() => {});
  }, [prefetchKey]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const state: LiveSongState =
    songId === null
      ? { status: "idle" }
      : result && result.id === songId && result.attempt === attempt
        ? result.state
        : { status: "loading" };
  return { state, retry };
}
