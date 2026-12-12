import { CHORD_SHAPES, FALLBACK_SHAPE, type ChordShape } from "@/data/chord-shapes";
import { NOTES_SHARP, noteIndex, parseChord } from "./transpose";

export type { ChordShape };

/**
 * Busca la forma de un acorde (americano). Normaliza bemoles a sostenidos y, si hay bajo
 * (`G/B`), usa la forma del acorde sin bajo. Devuelve `null` si no hay datos.
 */
export function findChordShape(chord: string): ChordShape | null {
  const parsed = parseChord(chord);
  if (!parsed) return null;
  const idx = noteIndex(parsed.root);
  if (idx === null) return null;
  return CHORD_SHAPES[`${NOTES_SHARP[idx]}${parsed.suffix}`] ?? null;
}

export function getChordShape(chord: string): ChordShape {
  return findChordShape(chord) ?? FALLBACK_SHAPE;
}

// --- Geometría del diagrama (unidades de un viewBox de 175 × 185) ---

export const DIAGRAM = {
  width: 175,
  height: 185,
  left: 35,
  right: 145,
  top: 30,
  bottom: 158,
  stringSpacing: 22,
  fretSpacing: 32,
  fretCount: 4,
  dotRadius: 7.5,
  openRadius: 4,
  markerY: 16,
} as const;

export type DiagramLine = { x1: number; y1: number; x2: number; y2: number };

export type DiagramMarker =
  | { kind: "muted"; string: number; x: number; y: number }
  | { kind: "open"; string: number; x: number; y: number; r: number }
  | { kind: "dot"; string: number; fret: number; x: number; y: number; r: number };

export type ChordDiagram = {
  width: number;
  height: number;
  baseFret: number;
  /** Cejuela gruesa (solo cuando el diagrama empieza en el traste 1). */
  hasNut: boolean;
  /** Posición de la etiqueta del traste inicial (solo si `baseFret > 1`). */
  baseFretLabel: { text: string; x: number; y: number } | null;
  /** Línea superior del diagrama. */
  nut: DiagramLine;
  /** Trastes horizontales (sin la línea superior). */
  fretLines: DiagramLine[];
  /** 6 cuerdas verticales, de la 6.ª a la 1.ª. */
  stringLines: DiagramLine[];
  markers: DiagramMarker[];
};

/** Función pura: forma → geometría. No genera HTML ni SVG. */
export function getChordDiagram(shape: ChordShape): ChordDiagram {
  const d = DIAGRAM;
  const fretLines: DiagramLine[] = [];
  for (let f = 1; f <= d.fretCount; f++) {
    const y = d.top + f * d.fretSpacing;
    fretLines.push({ x1: d.left, y1: y, x2: d.right, y2: y });
  }

  const stringLines: DiagramLine[] = [];
  const markers: DiagramMarker[] = [];
  shape.frets.forEach((fret, s) => {
    const x = d.left + s * d.stringSpacing;
    stringLines.push({ x1: x, y1: d.top, x2: x, y2: d.bottom });
    if (fret === -1) markers.push({ kind: "muted", string: s, x, y: d.markerY });
    else if (fret === 0) markers.push({ kind: "open", string: s, x, y: d.markerY, r: d.openRadius });
    else
      markers.push({
        kind: "dot",
        string: s,
        fret,
        x,
        y: d.top + (fret - 0.5) * d.fretSpacing,
        r: d.dotRadius,
      });
  });

  return {
    width: d.width,
    height: d.height,
    baseFret: shape.baseFret,
    hasNut: shape.baseFret === 1,
    baseFretLabel:
      shape.baseFret > 1 ? { text: `${shape.baseFret}fr`, x: d.left - 11, y: d.top + 20 } : null,
    nut: { x1: d.left, y1: d.top, x2: d.right, y2: d.top },
    fretLines,
    stringLines,
    markers,
  };
}
