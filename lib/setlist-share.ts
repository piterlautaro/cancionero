import type { Setlist } from "@/lib/types";

/**
 * Enlace inteligente de un setlist: el nombre y las canciones (solo ids; el tono y el capo son ajuste personal de cada quien) viajan dentro del propio
 * identificador de la URL (`/shared-setlist/{token}`), sin servidor ni base de datos. El token es JSON compacto
 * `{ n, s: [songId, …] }` en UTF-8 y base64url. Pura: sin React ni `window`.
 */

export const SHARED_SETLIST_PATH = "/shared-setlist";
const MAX_ENTRIES = 200;
const MAX_NAME = 120;
const MAX_TOKEN = 16_000;

export type SharedSetlist = { name: string; songIds: string[] };

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(token: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

/** Identificador compartible del setlist (el segmento de la URL, sin codificar de más: ya es URL-safe). */
export function encodeSetlistToken(setlist: Pick<Setlist, "name" | "entries">): string {
  const payload = { n: setlist.name, s: setlist.entries.map((e) => e.songId) };
  return toBase64Url(JSON.stringify(payload));
}

/** Interpreta un identificador compartido; `null` si está corrupto o no tiene la forma esperada. */
export function decodeSetlistToken(token: string): SharedSetlist | null {
  if (token.length === 0 || token.length > MAX_TOKEN) return null;
  const json = fromBase64Url(token);
  if (json === null) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const { n, s } = raw as { n?: unknown; s?: unknown };
  if (typeof n !== "string" || !Array.isArray(s) || s.length > MAX_ENTRIES) return null;
  const name = n.trim().slice(0, MAX_NAME);
  if (name === "") return null;
  const seen = new Set<string>();
  const songIds: string[] = [];
  for (const id of s) {
    if (typeof id !== "string" || id === "") return null;
    if (seen.has(id)) continue;
    seen.add(id);
    songIds.push(id);
  }
  return { name, songIds };
}

/** Ruta relativa del enlace compartido. */
export function sharedSetlistPath(setlist: Pick<Setlist, "name" | "entries">): string {
  return `${SHARED_SETLIST_PATH}/${encodeSetlistToken(setlist)}`;
}

/** Mensaje por defecto al compartir por WhatsApp. */
export function shareMessage(name: string, url: string): string {
  return `Te comparto la siguiente setlist: ${name}. Ábrela aquí: ${url}`;
}

export function whatsappShareHref(name: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(shareMessage(name, url))}`;
}
