import type { Song } from "@/lib/types";

export type CatalogPill = "all" | "favoritas" | "adoracion" | "jubilo" | `key:${string}`;

export type CatalogFilter = {
  query?: string;
  pill?: CatalogPill;
  /** Ids de las canciones favoritas del usuario: son las que muestra la píldora «Favoritas». */
  favorites?: ReadonlySet<string>;
  /**
   * Tono con el que se toca cada canción cuando difiere del escrito (id → tono): el que el usuario eligió al
   * transponerla. La búsqueda por tono y las píldoras de tono usan este tono en lugar del original.
   */
  keys?: Readonly<Record<string, string>>;
};

export type LetterGroup = { letter: string; songs: Song[] };

/** Minúsculas y sin tildes, para buscar sin importar acentos. */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

const TAG_LABELS: Readonly<Record<string, string>> = { adoracion: "Adoración", jubilo: "Júbilo" };

/** Texto de un tag para mostrar en la interfaz (con tildes); los tags desconocidos se muestran tal cual. */
export function tagLabel(tag: string): string {
  return TAG_LABELS[normalize(tag)] ?? tag;
}

function lyricsOf(song: Song): string {
  return song.sections.filter((s) => s.type !== "tab").flatMap((s) => s.lines.map((l) => l.lyrics)).join(" ");
}

function matchesQuery(song: Song, query: string, key: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  return (
    normalize(song.title).includes(q) ||
    normalize(song.artist ?? "").includes(q) ||
    normalize(lyricsOf(song)).includes(q) ||
    normalize(key) === q
  );
}

function matchesPill(song: Song, pill: CatalogPill, favorites: ReadonlySet<string>, key: string): boolean {
  if (pill === "all") return true;
  if (pill === "favoritas") return favorites.has(song.id);
  if (pill.startsWith("key:")) return normalize(key) === normalize(pill.slice(4));
  return song.tags.some((t) => normalize(t) === pill);
}

const NO_FAVORITES: ReadonlySet<string> = new Set();

/** Filtra por texto (título, artista, letra, tono exacto, el transpuesto si hay `keys`) y por píldora. «Favoritas» usa `favorites`, no los tags. */
export function filterSongs(
  songs: readonly Song[],
  { query = "", pill = "all", favorites = NO_FAVORITES, keys }: CatalogFilter = {},
): Song[] {
  return songs.filter((s) => {
    const key = keys?.[s.id] ?? s.key ?? "";
    return matchesQuery(s, query, key) && matchesPill(s, pill, favorites, key);
  });
}

/** Lo mínimo de una canción para filtrarla por nombre (sin letra, que solo existe en el servidor). */
export type SongSummaryLike = { title: string; artist?: string; key?: string; tags?: readonly string[] };

/** Filtra por categoría («adoracion» / «jubilo»); `all` no filtra. */
export function filterByCategory<T extends SongSummaryLike>(songs: readonly T[], category: "all" | "adoracion" | "jubilo"): T[] {
  if (category === "all") return [...songs];
  return songs.filter((s) => (s.tags ?? []).some((t) => normalize(t) === category));
}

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
