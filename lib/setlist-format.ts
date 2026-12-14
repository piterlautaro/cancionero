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

const CHILE_TZ = "America/Santiago";
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/**
 * Fecha (año, mes 1-12, día) del servicio de domingo que corresponde a `now`, en hora de Chile.
 * Domingo antes de las 13:00 → ese mismo domingo; domingo desde las 13:00 o cualquier otro día → el domingo siguiente.
 */
export function nextServiceSunday(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CHILE_TZ,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const hour = Number(get("hour"));
  let ahead = (7 - weekday) % 7;
  if (weekday === 0 && hour >= 13) ahead = 7;
  const d = new Date(Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")) + ahead));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** Nombre por defecto de un setlist nuevo: «Domingo 21 de diciembre». */
export function defaultSetlistName(now: Date = new Date()): string {
  const { year, month, day } = nextServiceSunday(now);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday[0].toUpperCase()}${weekday.slice(1)} ${day} de ${MONTHS[month - 1]}`;
}
