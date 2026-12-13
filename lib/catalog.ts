import type { Song } from "@/lib/types";

export type CatalogPill = "all" | "favoritas" | "adoracion" | "jubilo" | `key:${string}`;

export type CatalogFilter = {
  query?: string;
  pill?: CatalogPill;
};

export type LetterGroup = { letter: string; songs: Song[] };

/** Minúsculas y sin tildes, para buscar sin importar acentos. */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function lyricsOf(song: Song): string {
  return song.sections.filter((s) => s.type !== "tab").flatMap((s) => s.lines.map((l) => l.lyrics)).join(" ");
}

function matchesQuery(song: Song, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  return (
    normalize(song.title).includes(q) ||
    normalize(song.artist ?? "").includes(q) ||
    normalize(lyricsOf(song)).includes(q) ||
    normalize(song.key ?? "") === q
  );
}

function matchesPill(song: Song, pill: CatalogPill): boolean {
  if (pill === "all") return true;
  if (pill.startsWith("key:")) return normalize(song.key ?? "") === normalize(pill.slice(4));
  const tag = pill === "favoritas" ? "favorita" : pill;
  return song.tags.some((t) => normalize(t) === tag);
}

/** Filtra por texto (título, artista, letra, tono exacto) y por píldora. */
export function filterSongs(songs: readonly Song[], { query = "", pill = "all" }: CatalogFilter = {}): Song[] {
  return songs.filter((s) => matchesQuery(s, query) && matchesPill(s, pill));
}

/** Lo mínimo de una canción para filtrarla por nombre (sin letra, que solo existe en el servidor). */
export type SongSummaryLike = { title: string; artist?: string; key?: string };

/** Filtra resúmenes por título, artista o tono exacto (las mismas reglas que `filterSongs`, sin la letra). */
export function filterSongSummaries<T extends SongSummaryLike>(songs: readonly T[], query: string): T[] {
  const q = normalize(query);
  if (!q) return [...songs];
  return songs.filter(
    (s) => normalize(s.title).includes(q) || normalize(s.artist ?? "").includes(q) || normalize(s.key ?? "") === q,
  );
}

/** Letra inicial para agrupar: A–Z sin tilde, o `#` si el título no empieza por letra. */
export function songLetter(song: Song): string {
  const first = normalize(song.title).replace(/^[^\p{L}\p{N}]+/u, "")[0];
  return first && /[a-z]/.test(first) ? first.toUpperCase() : "#";
}

/** Agrupa por letra inicial, con grupos y canciones en orden alfabético (`#` al final). */
export function groupByLetter(songs: readonly Song[]): LetterGroup[] {
  const sorted = [...songs].sort((a, b) =>
    a.title.localeCompare(b.title, "es", { sensitivity: "base" }),
  );
  const groups = new Map<string, Song[]>();
  for (const song of sorted) {
    const letter = songLetter(song);
    const list = groups.get(letter);
    if (list) list.push(song);
    else groups.set(letter, [song]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === "#" ? 1 : b === "#" ? -1 : a.localeCompare(b)))
    .map(([letter, list]) => ({ letter, songs: list }));
}
