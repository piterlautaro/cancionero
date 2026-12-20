import type { InstallPromptEvent } from "@/lib/pwa";

/**
 * Guarda el `beforeinstallprompt` (Chromium lo dispara una vez, al cargar cualquier página) para que
 * Ajustes pueda usarlo aunque el usuario llegue a esa página después.
 */
let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function getDeferredPrompt(): InstallPromptEvent | null {
  return deferred;
}

export function subscribeDeferredPrompt(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setDeferredPrompt(event: InstallPromptEvent | null) {
  deferred = event;
  emit();
}
