/** Tipos de dominio. Sin lógica. */

export type ChordToken = {
  /** Acorde tal como está escrito en el ChordPro, p. ej. `G/B`. */
  chord: string;
  /** Posición (índice de carácter) dentro del texto de la línea donde cae el acorde. */
  offset: number;
};

export type Line = {
  /** Letra de la línea sin los acordes en línea. */
  lyrics: string;
  chords: ChordToken[];
};

export type SectionType =
  | "verse"
  | "chorus"
  | "prechorus"
  | "bridge"
  /** Intro, interludio, solo… (normalmente solo acordes). */
  | "instrumental"
  /** Tablatura: las líneas se guardan tal cual, sin acordes en línea. */
  | "tab"
  /** Cualquier otra sección con nombre (Final, Tag, Rap…). */
  | "other";

export type Section = {
  type: SectionType;
  label?: string;
  lines: Line[];
};

export type Song = {
  /** Nombre del archivo `.cho` sin extensión. */
  id: string;
  title: string;
  artist?: string;
  key?: string;
  tempo?: number;
  capo?: number;
  tags: string[];
  sections: Section[];
};

export type SetlistEntry = {
  songId: string;
  key: string;
  capo: number;
};

export type Setlist = {
  id: string;
  name: string;
  entries: SetlistEntry[];
};

export type Role = "musician" | "vocalist";
export type Notation = "american" | "latin";
export type Accidentals = "sharp" | "flat";

export type Preferences = {
  role: Role;
  notation: Notation;
  accidentals: Accidentals;
  baseFontSize: string;
};
