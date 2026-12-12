/** Placeholder: reemplazar por la URL real del formulario (o definir NEXT_PUBLIC_SONG_REQUEST_URL). */
export const DEFAULT_SONG_REQUEST_URL = "https://forms.google.com";

/** Devuelve la URL solo si es https válida; si no, el valor por defecto. Sin React ni `window`. */
export function resolveSongRequestUrl(candidate: string | undefined | null): string {
  const value = candidate?.trim();
  if (!value) return DEFAULT_SONG_REQUEST_URL;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : DEFAULT_SONG_REQUEST_URL;
  } catch {
    return DEFAULT_SONG_REQUEST_URL;
  }
}
