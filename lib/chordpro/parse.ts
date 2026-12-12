import type { ChordToken, Line, Section, SectionType, Song } from "@/lib/types";

const SECTION_START: Record<string, SectionType> = {
  start_of_verse: "verse",
  sov: "verse",
  start_of_chorus: "chorus",
  soc: "chorus",
  start_of_bridge: "bridge",
  sob: "bridge",
};

const SECTION_END = new Set([
  "end_of_verse",
  "eov",
  "end_of_chorus",
  "eoc",
  "end_of_bridge",
  "eob",
]);

const DIRECTIVE_ALIASES: Record<string, string> = { t: "title", a: "artist" };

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

  const closeSection = () => {
    current = null;
    explicit = false;
  };

  for (const rawLine of text.replace(/^﻿/, "").split(/\r?\n/)) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith("#")) continue;

    const dm = trimmed.match(DIRECTIVE_RE);
    if (dm) {
      const name = DIRECTIVE_ALIASES[dm[1].toLowerCase()] ?? dm[1].toLowerCase();
      const value = dm[2]?.trim();

      if (name in SECTION_START) {
        closeSection();
        current = { type: SECTION_START[name], label: parseLabel(value), lines: [] };
        explicit = true;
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
      if (!explicit) closeSection();
      continue;
    }

    if (!current) {
      current = { type: "verse", lines: [] };
      explicit = false;
      song.sections.push(current);
    }
    current.lines.push(parseLine(rawLine.replace(/\s+$/, "")));
  }

  return song;
}
