/** Modelo puro del cancionero en PDF (sin jsPDF, React ni `window`): qué canciones entran, en qué orden y el índice. */
import type { Setlist, Song } from "@/lib/types";

export type PdfFormat = "full" | "compact" | "lyrics";
export type PdfScope = { kind: "all" } | { kind: "setlist"; setlist: Setlist };

export const PDF_FORMATS: ReadonlyArray<{ value: PdfFormat; label: string; hint: string }> = [
  { value: "full", label: "Completo", hint: "Letra con acordes arriba" },
  { value: "compact", label: "Compacto", hint: "Guía de acordes y secciones" },
  { value: "lyrics", label: "Solo letra", hint: "Ideal para vocalistas" },
];

/** Canción a imprimir con el tono y capo que le corresponden. */
export type BookletEntry = { song: Song; key: string; capo: number };

export type BookletPlan = { title: string; entries: BookletEntry[] };

export const ALL_SONGS_TITLE = "Cancionero Completo";

const byTitle = (a: Song, b: Song) => a.title.localeCompare(b.title, "es", { sensitivity: "base" });

/**
 * «Todas»: catálogo A–Z con el tono y capo de cada canción.
 * «Setlist»: respeta el orden, el tono y el capo guardados; omite ids que ya no existen en el catálogo.
 */
export function planBooklet(songs: readonly Song[], scope: PdfScope): BookletPlan {
  if (scope.kind === "all") {
    return {
      title: ALL_SONGS_TITLE,
      entries: [...songs].sort(byTitle).map((song) => ({ song, key: song.key ?? "", capo: song.capo ?? 0 })),
    };
  }
  const byId = new Map(songs.map((s) => [s.id, s]));
  const entries: BookletEntry[] = [];
  for (const e of scope.setlist.entries) {
    const song = byId.get(e.songId);
    if (song) entries.push({ song, key: e.key || song.key || "", capo: e.capo });
  }
  return { title: scope.setlist.name.trim() || "Setlist", entries };
}

/* Paginación del índice (A4 vertical, en puntos). La portada comparte hoja con las primeras filas. */
export const INDEX_ROWS_FIRST_PAGE = 28;
export const INDEX_ROWS_NEXT_PAGE = 36;

/** Hojas que ocupa la portada + índice para `count` canciones (mínimo 1, aunque esté vacío). */
export function indexPageCount(count: number): number {
  if (count <= INDEX_ROWS_FIRST_PAGE) return 1;
  return 1 + Math.ceil((count - INDEX_ROWS_FIRST_PAGE) / INDEX_ROWS_NEXT_PAGE);
}

export type IndexRow = {
  /** Posición 1-based en el cancionero. */
  number: number;
  songId: string;
  title: string;
  key: string;
  capo: number;
  /** Página (1-based) donde empieza la canción. */
  page: number;
};

/**
 * Índice con la página de inicio de cada canción. `pageCounts[i]` es cuántas hojas ocupa la canción `i`
 * (el render de canciones la conoce; la portada no depende de cómo se dibuje).
 */
export function buildIndex(entries: readonly BookletEntry[], pageCounts: readonly number[]): IndexRow[] {
  let page = indexPageCount(entries.length) + 1;
  return entries.map((entry, i) => {
    const row: IndexRow = {
      number: i + 1,
      songId: entry.song.id,
      title: entry.song.title,
      key: entry.key,
      capo: entry.capo,
      page,
    };
    page += Math.max(1, pageCounts[i] ?? 1);
    return row;
  });
}

/** Reparte las filas en hojas: la primera con menos cupo por la portada. */
export function paginateIndex(rows: readonly IndexRow[]): IndexRow[][] {
  const pages: IndexRow[][] = [rows.slice(0, INDEX_ROWS_FIRST_PAGE)];
  for (let i = INDEX_ROWS_FIRST_PAGE; i < rows.length; i += INDEX_ROWS_NEXT_PAGE) {
    pages.push(rows.slice(i, i + INDEX_ROWS_NEXT_PAGE));
  }
  return pages;
}

/** «Tono G · Capo 2», o solo lo que exista. */
export function metaLabel(key: string, capo: number): string {
  const parts: string[] = [];
  if (key) parts.push(`Tono ${key}`);
  if (capo > 0) parts.push(`Capo ${capo}`);
  return parts.join(" · ");
}

export function pdfFilename(title: string, date: Date): string {
  const slug =
    title
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "cancionero";
  return `${slug}-${date.toISOString().slice(0, 10)}.pdf`;
}
