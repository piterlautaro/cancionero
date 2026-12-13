import type { Section } from "@/lib/types";

/**
 * Una progresión por línea de la sección (acordes tal como están escritos). Las líneas con un solo acorde
 * (muy comunes cuando el acorde cambia por estrofa) se agrupan con sus vecinas en una sola progresión, para no
 * apilar un acorde por renglón. Lo usan el PDF compacto y el mapa de acordes de pantalla.
 */
export function compactProgressions(section: Section): string[][] {
  const progressions: string[][] = [];
  let pending: string[] = [];
  const flush = () => {
    if (pending.length > 0) progressions.push(pending);
    pending = [];
  };
  for (const line of section.lines) {
    if (line.chords.length === 0) continue;
    if (line.chords.length === 1) {
      pending.push(line.chords[0].chord);
    } else {
      flush();
      progressions.push(line.chords.map((c) => c.chord));
    }
  }
  flush();
  return progressions;
}
