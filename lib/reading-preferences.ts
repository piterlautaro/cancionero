import { formatChord } from "@/lib/chords/notation";
import { transposeChord } from "@/lib/chords/transpose";
import type { Accidentals, Notation, Preferences, Role } from "@/lib/types";

export type FontSizeId = "sm" | "md" | "lg" | "xl";

export const ROLE_OPTIONS: ReadonlyArray<{ value: Role; label: string }> = [
  { value: "musician", label: "Instrumentista" },
  { value: "vocalist", label: "Vocalista (Solo letra)" },
];

export const NOTATION_OPTIONS: ReadonlyArray<{ value: Notation; label: string }> = [
  { value: "american", label: "C · D · E (Americano)" },
  { value: "latin", label: "Do · Re · Mi (Latino)" },
];

export const ACCIDENTAL_OPTIONS: ReadonlyArray<{ value: Accidentals; label: string }> = [
  { value: "sharp", label: "Sostenidos (#)" },
  { value: "flat", label: "Bemoles (b)" },
];

export const FONT_SIZE_OPTIONS: ReadonlyArray<{ value: FontSizeId; label: string; px: number }> = [
  { value: "sm", label: "Pequeño", px: 14 },
  { value: "md", label: "Medio", px: 16 },
  { value: "lg", label: "Grande", px: 18 },
  { value: "xl", label: "Muy grande", px: 20 },
];

export const FONT_SIZE_IDS: FontSizeId[] = FONT_SIZE_OPTIONS.map((o) => o.value);

/** Tamaño en px de un tamaño base; un valor desconocido se trata como el medio. */
export function fontSizePx(id: string): number {
  return (FONT_SIZE_OPTIONS.find((o) => o.value === id) ?? FONT_SIZE_OPTIONS[1]).px;
}

const PREVIEW_PROGRESSION = ["C", "F", "G", "Am"];
const PREVIEW_STEPS = 1;

/** Progresión de ejemplo transpuesta +1 semitono con la notación y alteraciones elegidas. */
export function previewChords(prefs: Pick<Preferences, "notation" | "accidentals">): string[] {
  return PREVIEW_PROGRESSION.map((c) =>
    formatChord(transposeChord(c, PREVIEW_STEPS, prefs.accidentals), prefs.notation),
  );
}

/** Las canciones abren sin acordes por defecto para el perfil vocalista. */
export function chordsVisibleByDefault(role: Role): boolean {
  return role !== "vocalist";
}
