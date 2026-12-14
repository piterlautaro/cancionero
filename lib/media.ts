import type { MediaLink } from "@/lib/types";

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const SPOTIFY_ID = /^[A-Za-z0-9]{10,32}$/;
const SPOTIFY_TYPES = new Set(["track", "album", "playlist", "episode", "show", "artist"]);

function parseUrl(raw: string): URL | null {
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/** Id de un vídeo de YouTube (`watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, `/live/`) o `null`. */
export function youtubeId(raw: string): string | null {
  const url = parseUrl(raw);
  if (!url) return null;
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  let id: string | undefined;
  if (host === "youtu.be") id = parts[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parts[0] === "watch") id = url.searchParams.get("v") ?? undefined;
    else if (["embed", "shorts", "live", "v"].includes(parts[0])) id = parts[1];
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

/** Tipo e id de un enlace de Spotify (`open.spotify.com/track/ID`, con o sin `intl-xx`) o `null`. */
export function spotifyResource(raw: string): { type: string; id: string } | null {
  const url = parseUrl(raw);
  if (!url || url.hostname !== "open.spotify.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0]?.startsWith("intl-")) parts.shift();
  if (parts[0] === "embed") parts.shift();
  const [type, id] = parts;
  return type && id && SPOTIFY_TYPES.has(type) && SPOTIFY_ID.test(id) ? { type, id } : null;
}

/**
 * Convierte el valor de `{youtube: …}` o `{spotify: …}` en un enlace embebible. Devuelve `null` si la URL no es
 * del servicio indicado (la directiva se ignora, igual que un `{tempo}` no numérico).
 */
export function parseMediaLink(kind: MediaLink["kind"], raw: string): MediaLink | null {
  if (kind === "youtube") {
    const id = youtubeId(raw);
    return id
      ? {
          kind,
          id,
          href: `https://www.youtube.com/watch?v=${id}`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        }
      : null;
  }
  const res = spotifyResource(raw);
  return res
    ? {
        kind,
        id: `${res.type}/${res.id}`,
        href: `https://open.spotify.com/${res.type}/${res.id}`,
        embedUrl: `https://open.spotify.com/embed/${res.type}/${res.id}`,
      }
    : null;
}
