import type { Notation } from "@/lib/types";
import { noteIndex, parseChord } from "./transpose";

const LATIN_NATURAL: Record<string, string> = {
  C: "Do",
  D: "Re",
  E: "Mi",
  F: "Fa",
  G: "Sol",
  A: "La",
  B: "Si",
};

const SPANISH_ROOT_NAMES = [
  "Do",
  "Do# / Reb",
  "Re",
  "Re# / Mib",
  "Mi",
  "Fa",
  "Fa# / Solb",
  "Sol",
  "Sol# / Lab",
  "La",
  "La# / Sib",
  "Si",
];

// `Map` (y no un objeto) para que sufijos como `constructor` no resuelvan a propiedades heredadas.
const SPANISH_QUALITIES = new Map<string, string>([
  ["", "Mayor"],
  ["m", "Menor"],
  ["7", "Séptima"],
  ["m7", "Menor Séptima"],
]);

function toLatinNote(note: string): string {
  return LATIN_NATURAL[note[0]] + note.slice(1);
}

/** Muestra un acorde (escrito en notación americana) en la notación pedida. Conserva `#`/`b` y el bajo. */
export function formatChord(chord: string, notation: Notation): string {
  if (notation === "american") return chord;
  const parsed = parseChord(chord);
  if (!parsed) return chord;
  const bass = parsed.bass ? `/${toLatinNote(parsed.bass)}` : "";
  return `${toLatinNote(parsed.root)}${parsed.suffix}${bass}`;
}

/** Nombre hablado del acorde, p. ej. `Em` → `Mi Menor`, `F#7` → `Fa# / Solb Séptima`. */
export function getSpanishChordTitle(chord: string): string {
  const parsed = parseChord(chord);
  if (!parsed) return chord;
  const idx = noteIndex(parsed.root);
  if (idx === null) return chord;
  const rootName = SPANISH_ROOT_NAMES[idx];
  const quality = SPANISH_QUALITIES.get(parsed.suffix);
  // Calidades no reconocidas (sus4, dim, maj7…): se conserva el símbolo en vez de inventar una calidad.
  return `${rootName} ${quality ?? parsed.suffix}`.trim();
}
