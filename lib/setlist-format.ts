import type { Setlist } from "@/lib/types";

/** «0 canciones», «1 canción», «5 canciones». */
export function songCountLabel(count: number): string {
  return count === 1 ? "1 canción" : `${count} canciones`;
}

/** Subtítulo de una fila del modal: «5 canciones · Activo». */
export function setlistSubtitle(setlist: Setlist, active: boolean): string {
  const count = songCountLabel(setlist.entries.length);
  return active ? `${count} · Activo` : count;
}

/** Nombre de lista listo para crear, o `null` si queda vacío tras recortar. */
export function normalizeListName(raw: string): string | null {
  const name = raw.trim();
  return name === "" ? null : name;
}
