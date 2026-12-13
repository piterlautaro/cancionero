import { useMemo } from "react";
import { FAVORITES_KEY } from "@/lib/keys";
import { sanitizeFavorites, toggleFavorite, withFavorite } from "@/lib/favorites";
import { createPersistedStore } from "./create-store";

export const favoritesStore = createPersistedStore<string[]>({
  key: FAVORITES_KEY,
  initial: [],
  sanitize: sanitizeFavorites,
});

export const favoritesActions = {
  toggle: (songId: string) => favoritesStore.set((list) => toggleFavorite(list, songId)),
  set: (songId: string, on: boolean) => favoritesStore.set((list) => withFavorite(list, songId, on)),
};

/** Ids favoritos como `Set` (estable mientras la lista no cambie) y las acciones del store. */
export function useFavorites() {
  const list = favoritesStore.useStore();
  const ids = useMemo(() => new Set(list), [list]);
  return [ids, favoritesActions] as const;
}
