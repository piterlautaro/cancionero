/**
 * Maqueta pura de una canción para el PDF (sin jsPDF, React ni `window`): convierte una entrada del
 * cancionero en bloques con altura y posición ya resueltas, y los reparte en hojas. El render solo dibuja.
 * La anchura de los textos la da `measure`, así que se puede probar con una medida falsa.
 */
import { formatChord } from "@/lib/chords/notation";
import { semitonesBetween, transposeChord } from "@/lib/chords/transpose";
import type { Preferences, Section, SectionType } from "@/lib/types";
import { metaLabel, type BookletEntry, type PdfFormat } from "./booklet";

export type FontSpec = {
  family: "helvetica" | "courier";
  style: "normal" | "bold" | "italic";
  size: number;
};
export type Measure = (text: string, font: FontSpec) => number;

export type LayoutPrefs = Pick<Preferences, "notation" | "accidentals">;

export const FONTS = {
  title: { family: "helvetica", style: "bold", size: 20 },
  sub: { family: "helvetica", style: "normal", size: 10 },
  label: { family: "helvetica", style: "bold", size: 9 },
  hint: { family: "helvetica", style: "italic", size: 9 },
  lyric: { family: "helvetica", style: "normal", size: 11 },
  chord: { family: "helvetica", style: "bold", size: 10 },
  progression: { family: "helvetica", style: "bold", size: 11 },
  mono: { family: "courier", style: "normal", size: 8.5 },
} as const satisfies Record<string, FontSpec>;

/** Alturas (pt) de cada tipo de bloque; el render las usa para colocar las líneas base. */
export const HEIGHTS = {
  titleLine: 24,
  titleSub: 16,
  titleRule: 14,
  label: 22,
  lyricWithChords: 30,
  lyric: 16,
  chordRow: 17,
  mono: 11,
  groupGap: 12,
} as const;

export const MAX_TITLE_LINES = 3;
const MIN_CHORD_GAP = 6;
const COMPACT_REFERENCE_WORDS = 4;
const CHORD_SEPARATOR = " - ";

export type PlacedChord = { text: string; x: number };

export type Block =
  | { kind: "title"; lines: string[]; sub: string; height: number }
  | { kind: "label"; text: string; hint?: string; height: number }
  | { kind: "lyric"; text: string; chords: PlacedChord[]; height: number }
  | { kind: "chords"; text: string; font: "chord" | "progression"; height: number }
  | { kind: "mono"; text: string; height: number };

/** Bloques que conviene no separar de su sección; `gapBefore` es el aire previo (se pierde al inicio de hoja). */
export type Group = { gapBefore: number; blocks: Block[] };

/** El PDF solo usa Latin-1: el «…» tipográfico se sustituye por tres puntos para no salir corrupto. */
export function pdfText(text: string): string {
  return text.replace(/…/g, "...");
}

/** Semitonos que separan el tono original de la canción del tono elegido (0 si falta alguno). */
export function keyShift(entry: BookletEntry): number {
  if (!entry.song.key || !entry.key) return 0;
  return semitonesBetween(entry.song.key, entry.key) ?? 0;
}

/**
 * Acorde tal como se imprime: transpuesto al tono elegido, menos el capo (la postura que se pisa; igual que
 * P-C5), con las alteraciones y la notación de las preferencias. Sin cambio de tono ni capo se respeta
 * el acorde tal como está escrito en la canción.
 */
export function chordFormatter(entry: BookletEntry, prefs: LayoutPrefs): (chord: string) => string {
  const steps = keyShift(entry) - entry.capo;
  return (chord) =>
    formatChord(steps % 12 === 0 ? chord : transposeChord(chord, steps, prefs.accidentals), prefs.notation);
}

/**
 * Rangos [inicio, fin) del texto que caben en `maxWidth`, cortando en espacios (o por caracteres si una palabra
 * no cabe sola). El primer rango conserva la sangría inicial; el resto empieza en su primera palabra.
 */
export function wrapRanges(
  text: string,
  maxWidth: number,
  widthOf: (s: string) => number,
): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  let start = 0;
  let end = 0;
  let open = false;
  for (const m of text.matchAll(/\S+/g)) {
    const wordStart = m.index!;
    const wordEnd = wordStart + m[0].length;
    if (!open) {
      open = true;
      end = wordEnd;
    } else if (widthOf(text.slice(start, wordEnd)) <= maxWidth) {
      end = wordEnd;
    } else {
      ranges.push([start, end]);
      start = wordStart;
      end = wordEnd;
    }
    while (widthOf(text.slice(start, end)) > maxWidth && end - start > 1) {
      let cut = end - 1;
      while (cut > start + 1 && widthOf(text.slice(start, cut)) > maxWidth) cut--;
      ranges.push([start, cut]);
      start = cut;
    }
  }
  ranges.push([start, open ? end : 0]);
  return ranges;
}

/** Líneas de `text` que caben en `maxWidth` (máximo `max` si se indica; la última se recorta con «...»). */
export function wrapLines(text: string, maxWidth: number, widthOf: (s: string) => number, max = Infinity): string[] {
  const lines = wrapRanges(text, maxWidth, widthOf).map(([s, e]) => text.slice(s, e));
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1].trimEnd();
  while (last.length > 1 && widthOf(`${last}...`) > maxWidth) last = last.slice(0, -1);
  kept[max - 1] = `${last}...`;
  return kept;
}

/** Reparte `items` en filas unidas por `sep` que caben en `maxWidth`. */
export function wrapItems(items: readonly string[], sep: string, maxWidth: number, widthOf: (s: string) => number): string[] {
  const rows: string[] = [];
  let row = "";
  for (const item of items) {
    const candidate = row ? `${row}${sep}${item}` : item;
    if (row && widthOf(candidate) > maxWidth) {
      rows.push(row);
      row = item;
    } else {
      row = candidate;
    }
  }
  if (row) rows.push(row);
  return rows;
}

const DEFAULT_LABELS: Partial<Record<SectionType, string>> = {
  chorus: "Coro",
  prechorus: "Pre-coro",
  bridge: "Puente",
  instrumental: "Instrumental",
  tab: "Tablatura",
};

function sectionLabel(section: Section): string | undefined {
  return section.label ?? DEFAULT_LABELS[section.type];
}

/** «Sublime gracia del Señor ...»: las primeras palabras de la sección, para reconocerla sin imprimir la letra. */
export function compactReference(section: Section): string {
  const lyrics = section.lines.map((l) => l.lyrics.trim()).filter(Boolean);
  if (lyrics.length === 0) return "";
  const words = lyrics.join(" ").split(/\s+/);
  const head = words.slice(0, COMPACT_REFERENCE_WORDS).join(" ");
  return words.length > COMPACT_REFERENCE_WORDS ? `${head} ...` : head;
}

type Ctx = {
  entry: BookletEntry;
  format: PdfFormat;
  width: number;
  measure: Measure;
  fmt: (chord: string) => string;
};

const widthIn = (ctx: Ctx, font: keyof typeof FONTS) => (s: string) => ctx.measure(s, FONTS[font]);

function lyricBlocks(ctx: Ctx, section: Section): Block[] {
  const blocks: Block[] = [];
  const lyricWidth = widthIn(ctx, "lyric");
  const chordWidth = widthIn(ctx, "chord");
  for (const line of section.lines) {
    const text = pdfText(line.lyrics).replace(/\s+$/, "");
    const chords = line.chords.map((c) => ({ text: pdfText(ctx.fmt(c.chord)), offset: c.offset }));
    if (ctx.format === "lyrics") {
      if (!text.trim()) continue;
      for (const [s, e] of wrapRanges(text, ctx.width, lyricWidth)) {
        blocks.push({ kind: "lyric", text: text.slice(s, e), chords: [], height: HEIGHTS.lyric });
      }
      continue;
    }
    if (!text.trim()) {
      // Línea solo de acordes (intros, interludios): una fila de acordes separados.
      if (chords.length > 0) {
        for (const row of wrapItems(chords.map((c) => c.text), "   ", ctx.width, chordWidth)) {
          blocks.push({ kind: "chords", text: row, font: "chord", height: HEIGHTS.chordRow });
        }
      }
      continue;
    }
    const ranges = wrapRanges(text, ctx.width, lyricWidth);
    ranges.forEach(([s, e], i) => {
      const last = i === ranges.length - 1;
      const placed: PlacedChord[] = [];
      let free = 0;
      for (const c of chords) {
        // Cada rango se queda con los acordes hasta el inicio del siguiente (los de los espacios cortados incluidos).
        const from = i === 0 ? 0 : s;
        const to = last ? Infinity : ranges[i + 1][0];
        if (c.offset < from || c.offset >= to) continue;
        const x = Math.max(lyricWidth(text.slice(s, Math.min(c.offset, e))), free);
        placed.push({ text: c.text, x });
        free = x + chordWidth(c.text) + MIN_CHORD_GAP;
      }
      blocks.push({
        kind: "lyric",
        text: text.slice(s, e),
        chords: placed,
        height: placed.length > 0 ? HEIGHTS.lyricWithChords : HEIGHTS.lyric,
      });
    });
  }
  return blocks;
}

function tabBlocks(ctx: Ctx, section: Section): Block[] {
  const monoWidth = widthIn(ctx, "mono");
  return section.lines.flatMap((line): Block[] => {
    const text = pdfText(line.lyrics);
    const rows: string[] = [];
    // Las tablaturas no se reajustan por palabras: se parten por caracteres si exceden la hoja.
    for (let rest = text; ; ) {
      let cut = rest.length;
      while (cut > 1 && monoWidth(rest.slice(0, cut)) > ctx.width) cut--;
      rows.push(rest.slice(0, cut));
      rest = rest.slice(cut);
      if (!rest) break;
    }
    return rows.map((r) => ({ kind: "mono", text: r, height: HEIGHTS.mono }));
  });
}

/**
 * Una progresión por línea de la canción. Las líneas con un solo acorde (muy comunes cuando el acorde cambia por
 * estrofa) se agrupan con sus vecinas en una sola progresión, para no apilar un acorde por renglón.
 */
function compactBlocks(ctx: Ctx, section: Section): Block[] {
  const progression = widthIn(ctx, "progression");
  const progressions: string[][] = [];
  let pending: string[] = [];
  const flush = () => {
    if (pending.length > 0) progressions.push(pending);
    pending = [];
  };
  for (const line of section.lines) {
    if (line.chords.length === 0) continue;
    const chords = line.chords.map((c) => pdfText(ctx.fmt(c.chord)));
    if (chords.length === 1) {
      pending.push(chords[0]);
    } else {
      flush();
      progressions.push(chords);
    }
  }
  flush();
  return progressions
    .flatMap((chords) => wrapItems(chords, CHORD_SEPARATOR, ctx.width, progression))
    .map((text): Block => ({ kind: "chords", text, font: "progression", height: HEIGHTS.chordRow }));
}

function sectionGroup(ctx: Ctx, section: Section): Group | null {
  if (ctx.format === "lyrics" && section.type === "tab") return null;
  let body: Block[];
  let hint: string | undefined;
  if (section.type === "tab") {
    body = ctx.format === "compact" ? [] : tabBlocks(ctx, section);
    if (ctx.format === "compact") hint = "(Tablatura)";
  } else if (ctx.format === "compact") {
    body = compactBlocks(ctx, section);
    const ref = compactReference(section);
    hint = ref ? `(${pdfText(ref)})` : section.type === "instrumental" ? "(Instrumental)" : undefined;
  } else {
    body = lyricBlocks(ctx, section);
  }
  if (ctx.format === "lyrics" && body.length === 0) return null; // sin letra (instrumentales)
  const label = sectionLabel(section);
  const blocks: Block[] = [];
  if (label || hint) {
    blocks.push({ kind: "label", text: pdfText(label ?? "").toUpperCase(), hint, height: HEIGHTS.label });
  }
  blocks.push(...body);
  return blocks.length > 0 ? { gapBefore: HEIGHTS.groupGap, blocks } : null;
}

function titleBlock(ctx: Ctx, prefs: LayoutPrefs): Block {
  const { song } = ctx.entry;
  const lines = wrapLines(pdfText(song.title), ctx.width, widthIn(ctx, "title"), MAX_TITLE_LINES);
  const parts = [song.artist ? pdfText(song.artist) : ""];
  // «Solo letra» no lleva datos técnicos (tono, capo, BPM).
  if (ctx.format !== "lyrics") {
    const key = ctx.entry.key ? formatChord(ctx.entry.key, prefs.notation) : "";
    parts.push(metaLabel(key, ctx.entry.capo), song.tempo ? `${song.tempo} BPM` : "");
  }
  const sub = parts.filter(Boolean).join(" · ");
  return {
    kind: "title",
    lines,
    sub,
    height: lines.length * HEIGHTS.titleLine + (sub ? HEIGHTS.titleSub : 0) + HEIGHTS.titleRule,
  };
}

/** Grupos de la canción: el primero lleva el título y la primera sección para no dejar el título solo. */
export function layoutSong(
  entry: BookletEntry,
  format: PdfFormat,
  prefs: LayoutPrefs,
  width: number,
  measure: Measure,
): Group[] {
  const ctx: Ctx = { entry, format, width, measure, fmt: chordFormatter(entry, prefs) };
  const groups = entry.song.sections.map((s) => sectionGroup(ctx, s)).filter((g): g is Group => g !== null);
  const title = titleBlock(ctx, prefs);
  if (groups.length === 0) return [{ gapBefore: 0, blocks: [title] }];
  groups[0] = { gapBefore: 0, blocks: [title, ...groups[0].blocks] };
  return groups;
}

const groupHeight = (blocks: readonly Block[]) => blocks.reduce((sum, b) => sum + b.height, 0);
/** Títulos y etiquetas no se quedan al final de una hoja sin la línea que les sigue. */
const keepsWithNext = (b: Block) => b.kind === "title" || b.kind === "label";

/**
 * Reparte los grupos en hojas de `capacity` pt de alto. Una sección que cabe en una hoja entera no se parte
 * (pasa a la siguiente); una más larga se corta entre bloques, sin separar una etiqueta de su primera línea.
 */
export function paginateGroups(groups: readonly Group[], capacity: number): Group[][] {
  const pages: Group[][] = [[]];
  let remaining = capacity;
  const newPage = () => {
    pages.push([]);
    remaining = capacity;
  };
  const page = () => pages[pages.length - 1];

  for (const group of groups) {
    const total = groupHeight(group.blocks);
    const gap = page().length === 0 ? 0 : group.gapBefore;
    if (total + gap <= remaining) {
      page().push({ gapBefore: gap, blocks: group.blocks });
      remaining -= total + gap;
      continue;
    }
    if (total <= capacity && page().length > 0) {
      newPage();
      page().push({ gapBefore: 0, blocks: group.blocks });
      remaining -= total;
      continue;
    }
    // Sección más larga que una hoja: se corta entre bloques.
    let part: Block[] = [];
    let gapBefore = gap;
    remaining -= gap;
    const flush = () => {
      if (part.length > 0) page().push({ gapBefore, blocks: part });
      part = [];
      gapBefore = 0;
    };
    group.blocks.forEach((block, i) => {
      // Un título o etiqueta viaja con lo que le sigue.
      let need = block.height;
      for (let j = i; keepsWithNext(group.blocks[j]) && j + 1 < group.blocks.length; j++) {
        need += group.blocks[j + 1].height;
      }
      if (need > remaining && (part.length > 0 || page().length > 0)) {
        flush();
        newPage();
      }
      part.push(block);
      remaining -= block.height;
    });
    flush();
  }
  return pages;
}
