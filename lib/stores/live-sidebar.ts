import { LIVE_SIDEBAR_PINNED_KEY } from "@/lib/keys";
import { createPersistedStore } from "./create-store";

/**
 * Solo `true` ancla; cualquier otra cosa es «no anclada». El texto `true`/`false` que escribía la versión estática
 * ya se lee como booleano (es JSON válido), y es el mismo formato que valida el respaldo de Ajustes.
 */
export function sanitizeSidebarPinned(raw: unknown): boolean {
  return raw === true;
}

export const liveSidebarStore = createPersistedStore<boolean>({
  key: LIVE_SIDEBAR_PINNED_KEY,
  initial: false,
  sanitize: sanitizeSidebarPinned,
});

export const setSidebarPinned = (pinned: boolean) => liveSidebarStore.set(pinned);

/** Si el usuario prefiere el índice del Modo Atril anclado a la izquierda (solo se aplica en tablet y escritorio). */
export function useSidebarPinned() {
  return [liveSidebarStore.useStore(), setSidebarPinned] as const;
}
