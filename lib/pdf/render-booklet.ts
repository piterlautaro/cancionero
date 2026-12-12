/** Dibuja el PDF con jsPDF. Solo cliente (usa Blob/DOM al descargar); la lógica de qué imprimir vive en `booklet.ts`. */
import { jsPDF } from "jspdf";
import {
  buildIndex,
  indexPageCount,
  metaLabel,
  paginateIndex,
  type BookletPlan,
  type IndexRow,
  type PdfFormat,
} from "./booklet";

const MARGIN = 56;
const ROW_HEIGHT = 20;
const AMBER: [number, number, number] = [217, 119, 6];
const INK: [number, number, number] = [15, 23, 42];
const MUTED: [number, number, number] = [100, 116, 139];

export function formatLongDate(date: Date): string {
  return date.toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
}

function drawCover(doc: jsPDF, plan: BookletPlan, date: Date) {
  const width = doc.internal.pageSize.getWidth();
  doc.setTextColor(...AMBER);
  doc.setFont("helvetica", "bold").setFontSize(10);
  doc.text("CANCIONERO", MARGIN, MARGIN);
  doc.setTextColor(...INK).setFontSize(26);
  doc.text(doc.splitTextToSize(plan.title, width - MARGIN * 2) as string[], MARGIN, MARGIN + 34);
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(...MUTED);
  const count = plan.entries.length;
  doc.text(`${formatLongDate(date)} · ${count === 1 ? "1 canción" : `${count} canciones`}`, MARGIN, MARGIN + 62);
  doc.setDrawColor(226, 232, 240).line(MARGIN, MARGIN + 76, width - MARGIN, MARGIN + 76);
}

function drawIndexRow(doc: jsPDF, row: IndexRow, y: number) {
  const width = doc.internal.pageSize.getWidth();
  const right = width - MARGIN;
  doc.setFont("helvetica", "normal").setFontSize(11).setTextColor(...MUTED);
  doc.text(String(row.number).padStart(2, "0"), MARGIN, y);
  doc.setTextColor(...INK);
  doc.text(doc.splitTextToSize(row.title, right - MARGIN - 150)[0] as string, MARGIN + 26, y);
  const meta = metaLabel(row.key, row.capo);
  doc.setFontSize(9).setTextColor(...MUTED);
  if (meta) doc.text(meta, right - 36, y, { align: "right" });
  doc.setFontSize(11).setTextColor(...INK);
  doc.text(String(row.page), right, y, { align: "right" });
  // Enlace interno: toda la fila lleva a la página donde empieza la canción.
  doc.link(MARGIN, y - ROW_HEIGHT + 6, right - MARGIN, ROW_HEIGHT, { pageNumber: row.page });
}

/**
 * Parte 1 (P-A5a): portada, índice navegable y una hoja de cabecera por canción para que los enlaces
 * aterricen donde empieza cada una. El cuerpo según `format` (completo/compacto/solo letra) es P-A5b.
 */
export function renderBooklet(plan: BookletPlan, _format: PdfFormat, date: Date = new Date()): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setProperties({ title: plan.title, subject: "Cancionero" });
  const rows = buildIndex(plan.entries, plan.entries.map(() => 1));
  const pages = paginateIndex(rows);

  pages.forEach((pageRows, p) => {
    if (p > 0) doc.addPage();
    let y = MARGIN;
    if (p === 0) {
      drawCover(doc, plan, date);
      y = MARGIN + 110;
    } else {
      y = MARGIN + 10;
    }
    if (rows.length === 0) {
      doc.setFont("helvetica", "normal").setFontSize(11).setTextColor(...MUTED);
      doc.text("No hay canciones para exportar.", MARGIN, y);
    }
    for (const row of pageRows) {
      drawIndexRow(doc, row, y);
      y += ROW_HEIGHT;
    }
  });

  if (doc.getNumberOfPages() !== indexPageCount(rows.length)) throw new Error("Paginación del índice inconsistente");

  for (const [i, entry] of plan.entries.entries()) {
    doc.addPage();
    doc.setFont("helvetica", "bold").setFontSize(20).setTextColor(...INK);
    doc.text(doc.splitTextToSize(entry.song.title, doc.internal.pageSize.getWidth() - MARGIN * 2) as string[], MARGIN, MARGIN + 10);
    doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(...MUTED);
    const sub = [entry.song.artist, metaLabel(entry.key, entry.capo)].filter(Boolean).join(" · ");
    if (sub) doc.text(sub, MARGIN, MARGIN + 30);
    if (rows[i].page !== doc.getNumberOfPages()) throw new Error("Página de canción inconsistente con el índice");
  }
  return doc;
}
