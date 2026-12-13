/** Dibuja el PDF con jsPDF. Solo cliente (usa Blob/DOM al descargar); la lógica de qué imprimir vive en `booklet.ts`. */
import { jsPDF } from "jspdf";
import { formatChord } from "@/lib/chords/notation";
import { DEFAULT_PREFERENCES } from "@/lib/stores/preferences";
import {
  buildIndex,
  indexPageCount,
  metaLabel,
  paginateIndex,
  type BookletPlan,
  type IndexRow,
  type PdfFormat,
} from "./booklet";
import {
  FONTS,
  HEIGHTS,
  layoutSong,
  paginateGroups,
  type Block,
  type FontSpec,
  type Group,
  type LayoutPrefs,
} from "./song-layout";

const MARGIN = 56;
const ROW_HEIGHT = 20;
const AMBER: [number, number, number] = [217, 119, 6];
const INK: [number, number, number] = [15, 23, 42];
const MUTED: [number, number, number] = [100, 116, 139];

export function formatLongDate(date: Date): string {
  return date.toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
}

/** Líneas del título, como máximo `max` (la última se recorta con «…») para no desbordar la hoja. */
function titleLines(doc: jsPDF, text: string, width: number, max: number): string[] {
  const lines = doc.splitTextToSize(text, width) as string[];
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  kept[max - 1] = `${kept[max - 1].trimEnd().slice(0, -1)}…`;
  return kept;
}

/** Dibuja la portada y devuelve la `y` donde empieza el índice. */
function drawCover(doc: jsPDF, plan: BookletPlan, date: Date): number {
  const width = doc.internal.pageSize.getWidth();
  doc.setTextColor(...AMBER);
  doc.setFont("helvetica", "bold").setFontSize(10);
  doc.text("CANCIONERO", MARGIN, MARGIN);
  doc.setTextColor(...INK).setFontSize(26);
  const lines = titleLines(doc, plan.title, width - MARGIN * 2, 2);
  doc.text(lines, MARGIN, MARGIN + 34);
  // La fecha y el índice bajan lo que ocupen las líneas extra del título (una línea = layout base).
  const dateY = MARGIN + 34 + 28 + (lines.length - 1) * 30;
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(...MUTED);
  const count = plan.entries.length;
  doc.text(`${formatLongDate(date)} · ${count === 1 ? "1 canción" : `${count} canciones`}`, MARGIN, dateY);
  doc.setDrawColor(226, 232, 240).line(MARGIN, dateY + 14, width - MARGIN, dateY + 14);
  return dateY + 48;
}

function drawIndexRow(doc: jsPDF, row: IndexRow, y: number, prefs: LayoutPrefs) {
  const width = doc.internal.pageSize.getWidth();
  const right = width - MARGIN;
  doc.setFont("helvetica", "normal").setFontSize(11).setTextColor(...MUTED);
  doc.text(String(row.number).padStart(2, "0"), MARGIN, y);
  doc.setTextColor(...INK);
  doc.text(doc.splitTextToSize(row.title, right - MARGIN - 150)[0] as string, MARGIN + 26, y);
  const meta = metaLabel(row.key ? formatChord(row.key, prefs.notation) : "", row.capo);
  doc.setFontSize(9).setTextColor(...MUTED);
  if (meta) doc.text(meta, right - 36, y, { align: "right" });
  doc.setFontSize(11).setTextColor(...INK);
  doc.text(String(row.page), right, y, { align: "right" });
  // Enlace interno: toda la fila lleva a la página donde empieza la canción.
  doc.link(MARGIN, y - ROW_HEIGHT + 6, right - MARGIN, ROW_HEIGHT, { pageNumber: row.page });
}

function useFont(doc: jsPDF, font: FontSpec) {
  doc.setFont(font.family, font.style).setFontSize(font.size);
}

function drawBlock(doc: jsPDF, block: Block, y: number, width: number) {
  switch (block.kind) {
    case "title": {
      useFont(doc, FONTS.title);
      doc.setTextColor(...INK);
      block.lines.forEach((line, i) => doc.text(line, MARGIN, y + 16 + i * HEIGHTS.titleLine));
      const below = y + block.lines.length * HEIGHTS.titleLine;
      if (block.sub) {
        useFont(doc, FONTS.sub);
        doc.setTextColor(...MUTED).text(block.sub, MARGIN, below + 10);
      }
      doc.setDrawColor(226, 232, 240).line(MARGIN, y + block.height - 6, MARGIN + width, y + block.height - 6);
      return;
    }
    case "label": {
      useFont(doc, FONTS.label);
      doc.setTextColor(...INK).text(block.text, MARGIN, y + 14);
      if (block.hint) {
        const x = MARGIN + (block.text ? doc.getTextWidth(block.text) + 6 : 0);
        useFont(doc, FONTS.hint);
        doc.setTextColor(...MUTED).text(block.hint, x, y + 14);
      }
      return;
    }
    case "lyric": {
      const hasChords = block.chords.length > 0;
      if (hasChords) {
        useFont(doc, FONTS.chord);
        doc.setTextColor(...AMBER);
        for (const c of block.chords) doc.text(c.text, MARGIN + c.x, y + 11);
      }
      useFont(doc, FONTS.lyric);
      doc.setTextColor(...INK).text(block.text, MARGIN, y + (hasChords ? 25 : 11));
      return;
    }
    case "chords":
      useFont(doc, FONTS[block.font]);
      doc.setTextColor(...AMBER).text(block.text, MARGIN, y + 11);
      return;
    case "mono":
      useFont(doc, FONTS.mono);
      doc.setTextColor(...INK).text(block.text, MARGIN, y + 8);
      return;
  }
}

function drawPage(doc: jsPDF, groups: readonly Group[], width: number) {
  let y = MARGIN;
  for (const group of groups) {
    y += group.gapBefore;
    for (const block of group.blocks) {
      drawBlock(doc, block, y, width);
      y += block.height;
    }
  }
}

/**
 * PDF completo: portada, índice navegable y el cuerpo de cada canción según `format` (completo, compacto o solo
 * letra), con el tono/capo de cada entrada y la notación y alteraciones de `prefs`. Las canciones se dibujan
 * primero para conocer cuántas hojas ocupa cada una; después se rellenan portada e índice con las páginas reales.
 */
export function renderBooklet(
  plan: BookletPlan,
  format: PdfFormat,
  date: Date = new Date(),
  prefs: LayoutPrefs = DEFAULT_PREFERENCES,
): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setProperties({ title: plan.title, subject: "Cancionero" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;
  const capacity = pageHeight - MARGIN * 2;
  const measure = (text: string, font: FontSpec) => {
    useFont(doc, font);
    return doc.getTextWidth(text);
  };

  // Hojas reservadas para portada + índice (se dibujan al final, cuando se conocen las páginas).
  const indexPages = indexPageCount(plan.entries.length);
  for (let i = 1; i < indexPages; i++) doc.addPage();

  const startPages: number[] = [];
  const pageCounts: number[] = [];
  for (const entry of plan.entries) {
    const pages = paginateGroups(layoutSong(entry, format, prefs, contentWidth, measure), capacity);
    startPages.push(doc.getNumberOfPages() + 1);
    pageCounts.push(pages.length);
    for (const groups of pages) {
      doc.addPage();
      drawPage(doc, groups, contentWidth);
    }
  }

  const rows = buildIndex(plan.entries, pageCounts);
  rows.forEach((row, i) => {
    if (row.page !== startPages[i]) throw new Error("Página de canción inconsistente con el índice");
  });
  paginateIndex(rows).forEach((pageRows, p) => {
    doc.setPage(p + 1);
    let y = p === 0 ? drawCover(doc, plan, date) : MARGIN + 10;
    if (rows.length === 0) {
      doc.setFont("helvetica", "normal").setFontSize(11).setTextColor(...MUTED);
      doc.text("No hay canciones para exportar.", MARGIN, y);
    }
    for (const row of pageRows) {
      drawIndexRow(doc, row, y, prefs);
      y += ROW_HEIGHT;
    }
  });

  const total = doc.getNumberOfPages();
  if (total !== indexPages + pageCounts.reduce((a, b) => a + b, 0)) throw new Error("Paginación inconsistente");
  // Número de hoja al pie (el índice remite a estas páginas).
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...MUTED);
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    doc.text(String(p), pageWidth / 2, pageHeight - 28, { align: "center" });
  }
  return doc;
}
