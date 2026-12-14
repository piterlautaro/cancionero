import { parseMediaLink } from "@/lib/media";
import type { ChordToken, Line, Section, SectionType, Song } from "@/lib/types";

const SECTION_START: Record<string, SectionType> = {
  start_of_verse: "verse",
  sov: "verse",
  start_of_chorus: "chorus",
  soc: "chorus",
  start_of_bridge: "bridge",
  sob: "bridge",
  start_of_tab: "tab",
  sot: "tab",
};

const SECTION_END = new Set([
  "end_of_verse",
  "eov",
  "end_of_chorus",
  "eoc",
  "end_of_bridge",
  "eob",
  "end_of_tab",
  "eot",
]);

const COMMENT_DIRECTIVES = new Set(["comment", "c", "comment_italic", "ci", "comment_box", "cb"]);

function normalizeLabel(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Deduce el tipo de sección a partir de su etiqueta (`Verso 1`, `Pre-Coro`, `Puente 2`…). */
export function sectionTypeFromLabel(label: string | undefined): SectionType {
  if (!label) return "verse";
  const n = normalizeLabel(label);
  const starts = (...words: string[]) => words.some((w) => n === w || n.startsWith(w + " "));
  if (starts("tab", "tablatura")) return "tab";
  if (starts("pre coro", "precoro", "pre chorus", "prechorus")) return "prechorus";
  if (starts("coro", "estribillo", "chorus")) return "chorus";
  if (starts("puente", "bridge")) return "bridge";
  if (starts("verso", "estrofa", "verse")) return "verse";
  if (starts("intro", "interludio", "intermedio", "instrumental", "solo", "melodia", "vamp")) {
    return "instrumental";
  }
  return "other";
}

const DIRECTIVE_ALIASES: Record<string, string> = { t: "title", a: "artist", tags: "tag" };

const DIRECTIVE_RE = /^\{\s*([A-Za-z_]+)\s*(?::\s*(.*?))?\s*\}$/;

/** Separa una línea con acordes en línea (`[C]Hola [G]mundo`) en letra + acordes con su offset. */
export function parseLine(raw: string): Line {
  const chords: ChordToken[] = [];
  let lyrics = "";
  const re = /\[([^\]]*)\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    lyrics += raw.slice(last, m.index);
    const chord = m[1].trim();
    if (chord) chords.push({ chord, offset: lyrics.length });
    last = m.index + m[0].length;
  }
  lyrics += raw.slice(last);
  return { lyrics, chords };
}

function parseLabel(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const quoted = value.match(/label\s*=\s*"([^"]*)"/);
  const label = (quoted ? quoted[1] : value).trim();
  return label || undefined;
}

/** Convierte el texto de un `.cho` en una `Song`. `id` es el nombre del archivo sin extensión. */
export function parseChordPro(text: string, id: string): Song {
  const song: Song = { id, title: id, tags: [], sections: [] };
  let current: Section | null = null;
  /** `true` si la sección actual se abrió con una directiva (y no de forma implícita). */
  let explicit = false;

  /** Sección abierta con `{comment: …}` que aún no tiene líneas: una directiva `start_of_*` puede reutilizarla. */
  const isPendingComment = () => current !== null && !explicit && current.lines.length === 0;

  /**
   * Sección con etiqueta que una línea en blanco cerró: si lo siguiente es contenido (no una directiva),
   * continúa en ella. Así un coro o puente con líneas en blanco internas no se parte en dos.
   */
  let resumable: Section | null = null;

  const closeSection = () => {
    current = null;
    explicit = false;
  };

  for (const rawLine of text.replace(/^﻿/, "").split(/\r?\n/)) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith("#")) continue;

    const dm = trimmed.match(DIRECTIVE_RE);
    if (dm) {
      resumable = null;
      const name = DIRECTIVE_ALIASES[dm[1].toLowerCase()] ?? dm[1].toLowerCase();
      const value = dm[2]?.trim();

      if (name in SECTION_START) {
        const label = parseLabel(value);
        if (current && isPendingComment()) {
          // `{comment: Tab - Intro}` seguido de `{start_of_tab}`: una sola sección.
          current.type = SECTION_START[name];
          current.label = label ?? current.label;
        } else {
          closeSection();
          current = { type: SECTION_START[name], label, lines: [] };
          song.sections.push(current);
        }
        explicit = true;
      } else if (COMMENT_DIRECTIVES.has(name)) {
        // Convención de los .cho en español: `{comment: Verso 1}` abre una sección con etiqueta
        // que termina con la siguiente directiva de sección o con una línea en blanco.
        closeSection();
        const label = value?.trim() || undefined;
        current = { type: sectionTypeFromLabel(label), label, lines: [] };
        song.sections.push(current);
      } else if (SECTION_END.has(name)) {
        closeSection();
      } else if (value) {
        switch (name) {
          case "title":
            song.title = value;
            break;
          case "artist":
            song.artist = value;
            break;
          case "key":
            song.key = value;
            break;
          case "tempo": {
            const n = Number(value);
            if (Number.isFinite(n)) song.tempo = n;
            break;
          }
          case "capo": {
            const n = Number(value);
            if (Number.isInteger(n) && n >= 0) song.capo = n;
            break;
          }
          case "youtube":
          case "spotify": {
            const link = parseMediaLink(name, value);
            if (link && !song.media?.some((m) => m.href === link.href)) (song.media ??= []).push(link);
            break;
          }
          case "tag":
            for (const t of value.split(/[,\s]+/)) {
              if (t && !song.tags.includes(t)) song.tags.push(t);
            }
            break;
        }
      }
      continue;
    }

    if (trimmed === "") {
      // Una línea en blanco cierra solo las secciones implícitas.
      if (!explicit) {
        // Solo se actualiza si hay una sección abierta: una segunda línea en blanco no borra la guardada.
        if (current) resumable = current.label && current.lines.length > 0 ? current : null;
        closeSection();
      }
      // En tablaturas conserva la separación entre bloques.
      else if (current && current.type === "tab" && current.lines.length > 0) {
        current.lines.push({ lyrics: "", chords: [] });
      }
      continue;
    }

    if (!current && resumable) {
      current = resumable;
      explicit = false;
    }
    if (!current) {
      current = { type: "verse", lines: [] };
      explicit = false;
      song.sections.push(current);
    }
    const text = rawLine.replace(/\s+$/, "");
    current.lines.push(current.type === "tab" ? { lyrics: text, chords: [] } : parseLine(text));
  }

  // Quita líneas en blanco finales de las tabs y descarta secciones vacías (`{comment}` sin contenido).
  for (const s of song.sections) {
    while (s.type === "tab" && s.lines.length > 0 && s.lines[s.lines.length - 1].lyrics === "") s.lines.pop();
  }
  song.sections = song.sections.filter((s) => s.lines.length > 0);

  return song;
}
