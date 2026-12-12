/** Forma de un acorde en guitarra. `frets` va de la 6.ª a la 1.ª cuerda: -1 = muteada, 0 = al aire. */
export type ChordShape = {
  /** Traste donde empieza el diagrama (1 = cejuela superior). */
  baseFret: number;
  frets: [number, number, number, number, number, number];
  type: string;
};

/** Mayores, séptimas y menores de los 12 tonos (raíz con sostenidos). */
export const CHORD_SHAPES: Record<string, ChordShape> = {
  // Mayores
  C: { baseFret: 1, frets: [-1, 3, 2, 0, 1, 0], type: "Mayor · Abierto" },
  "C#": { baseFret: 4, frets: [-1, 1, 3, 3, 3, 1], type: "Mayor · Cejilla traste 4" },
  D: { baseFret: 1, frets: [-1, -1, 0, 2, 3, 2], type: "Mayor · Abierto" },
  "D#": { baseFret: 6, frets: [-1, 1, 3, 3, 3, 1], type: "Mayor · Cejilla traste 6" },
  E: { baseFret: 1, frets: [0, 2, 2, 1, 0, 0], type: "Mayor · Abierto" },
  F: { baseFret: 1, frets: [1, 3, 3, 2, 1, 1], type: "Mayor · Cejilla traste 1" },
  "F#": { baseFret: 2, frets: [1, 3, 3, 2, 1, 1], type: "Mayor · Cejilla traste 2" },
  G: { baseFret: 1, frets: [3, 2, 0, 0, 0, 3], type: "Mayor · Abierto" },
  "G#": { baseFret: 4, frets: [1, 3, 3, 2, 1, 1], type: "Mayor · Cejilla traste 4" },
  A: { baseFret: 1, frets: [-1, 0, 2, 2, 2, 0], type: "Mayor · Abierto" },
  "A#": { baseFret: 1, frets: [-1, 1, 3, 3, 3, 1], type: "Mayor · Cejilla traste 1" },
  B: { baseFret: 2, frets: [-1, 1, 3, 3, 3, 1], type: "Mayor · Cejilla traste 2" },
  // Séptimas
  C7: { baseFret: 1, frets: [-1, 3, 2, 3, 1, 0], type: "Séptima · Abierto" },
  "C#7": { baseFret: 4, frets: [-1, 1, 3, 1, 3, 1], type: "Séptima · Cejilla traste 4" },
  D7: { baseFret: 1, frets: [-1, -1, 0, 2, 1, 2], type: "Séptima · Abierto" },
  "D#7": { baseFret: 6, frets: [-1, 1, 3, 1, 3, 1], type: "Séptima · Cejilla traste 6" },
  E7: { baseFret: 1, frets: [0, 2, 0, 1, 0, 0], type: "Séptima · Abierto" },
  F7: { baseFret: 1, frets: [1, 3, 1, 2, 1, 1], type: "Séptima · Cejilla traste 1" },
  "F#7": { baseFret: 2, frets: [1, 3, 1, 2, 1, 1], type: "Séptima · Cejilla traste 2" },
  G7: { baseFret: 1, frets: [3, 2, 0, 0, 0, 1], type: "Séptima · Abierto" },
  "G#7": { baseFret: 4, frets: [1, 3, 1, 2, 1, 1], type: "Séptima · Cejilla traste 4" },
  A7: { baseFret: 1, frets: [-1, 0, 2, 0, 2, 0], type: "Séptima · Abierto" },
  "A#7": { baseFret: 1, frets: [-1, 1, 3, 1, 3, 1], type: "Séptima · Cejilla traste 1" },
  B7: { baseFret: 1, frets: [-1, 2, 1, 2, 0, 2], type: "Séptima · Abierto" },
  // Menores
  Cm: { baseFret: 3, frets: [-1, 1, 3, 3, 2, 1], type: "Menor · Cejilla traste 3" },
  "C#m": { baseFret: 4, frets: [-1, 1, 3, 3, 2, 1], type: "Menor · Cejilla traste 4" },
  Dm: { baseFret: 1, frets: [-1, -1, 0, 2, 3, 1], type: "Menor · Abierto" },
  "D#m": { baseFret: 6, frets: [-1, 1, 3, 3, 2, 1], type: "Menor · Cejilla traste 6" },
  Em: { baseFret: 1, frets: [0, 2, 2, 0, 0, 0], type: "Menor · Abierto" },
  Fm: { baseFret: 1, frets: [1, 3, 3, 1, 1, 1], type: "Menor · Cejilla traste 1" },
  "F#m": { baseFret: 2, frets: [1, 3, 3, 1, 1, 1], type: "Menor · Cejilla traste 2" },
  Gm: { baseFret: 3, frets: [1, 3, 3, 1, 1, 1], type: "Menor · Cejilla traste 3" },
  "G#m": { baseFret: 4, frets: [1, 3, 3, 1, 1, 1], type: "Menor · Cejilla traste 4" },
  Am: { baseFret: 1, frets: [-1, 0, 2, 2, 1, 0], type: "Menor · Abierto" },
  "A#m": { baseFret: 1, frets: [-1, 1, 3, 3, 2, 1], type: "Menor · Cejilla traste 1" },
  Bm: { baseFret: 2, frets: [-1, 1, 3, 3, 2, 1], type: "Menor · Cejilla traste 2" },
};

/** Forma de respaldo cuando no hay datos para el acorde. */
export const FALLBACK_SHAPE: ChordShape = {
  baseFret: 1,
  frets: [0, 2, 2, 1, 0, 0],
  type: "Postura estándar",
};
