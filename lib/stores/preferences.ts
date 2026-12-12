import { PREFERENCES_KEY } from "@/lib/keys";
import { FONT_SIZE_IDS } from "@/lib/reading-preferences";
import type { Accidentals, Notation, Preferences, Role } from "@/lib/types";
import { createPersistedStore } from "./create-store";

export const DEFAULT_PREFERENCES: Preferences = {
  role: "musician",
  notation: "american",
  accidentals: "sharp",
  baseFontSize: "md",
};

const ROLES: Role[] = ["musician", "vocalist"];
const NOTATIONS: Notation[] = ["american", "latin"];
const ACCIDENTALS: Accidentals[] = ["sharp", "flat"];

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Completa y valida cada campo; lo desconocido o inválido vuelve al valor por defecto. */
export function sanitizePreferences(raw: unknown): Preferences {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_PREFERENCES;
  return {
    role: pick(r.role, ROLES, d.role),
    notation: pick(r.notation, NOTATIONS, d.notation),
    accidentals: pick(r.accidentals, ACCIDENTALS, d.accidentals),
    baseFontSize: pick(r.baseFontSize, FONT_SIZE_IDS, d.baseFontSize),
  };
}

export const preferencesStore = createPersistedStore<Preferences>({
  key: PREFERENCES_KEY,
  initial: DEFAULT_PREFERENCES,
  sanitize: sanitizePreferences,
});

export function updatePreferences(patch: Partial<Preferences>) {
  preferencesStore.set((prev) => sanitizePreferences({ ...prev, ...patch }));
}

export function usePreferences() {
  return [preferencesStore.useStore(), updatePreferences] as const;
}
