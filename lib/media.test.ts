import { describe, expect, it } from "vitest";
import { parseChordPro } from "@/lib/chordpro/parse";
import { parseMediaLink, spotifyResource, youtubeId } from "./media";

describe("youtubeId", () => {
  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ?t=10",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=x",
    "https://www.youtube.com/embed/dQw4w9WgXcQ",
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
  ])("extrae el id de %s", (url) => {
    expect(youtubeId(url)).toBe("dQw4w9WgXcQ");
  });

  it.each(["", "nada", "https://example.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/corto", "javascript:alert(1)"])(
    "rechaza %j",
    (url) => {
      expect(youtubeId(url)).toBeNull();
    },
  );
});

describe("spotifyResource", () => {
  it("lee pistas, con o sin prefijo de idioma y parámetros", () => {
    const id = "4uLU6hMCjMI75M1A2tKUQC";
    expect(spotifyResource(`https://open.spotify.com/track/${id}?si=abc`)).toEqual({ type: "track", id });
    expect(spotifyResource(`https://open.spotify.com/intl-es/album/${id}`)).toEqual({ type: "album", id });
  });

  it("rechaza otros dominios y tipos desconocidos", () => {
    expect(spotifyResource("https://example.com/track/4uLU6hMCjMI75M1A2tKUQC")).toBeNull();
    expect(spotifyResource("https://open.spotify.com/user/4uLU6hMCjMI75M1A2tKUQC")).toBeNull();
  });
});

describe("parseMediaLink y directivas del .cho", () => {
  it("genera la URL de incrustación sin cookies de YouTube", () => {
    expect(parseMediaLink("youtube", "https://youtu.be/dQw4w9WgXcQ")?.embedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
  });

  it("no acepta un enlace de Spotify en {youtube}", () => {
    expect(parseMediaLink("youtube", "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC")).toBeNull();
  });

  it("el parser acumula enlaces válidos, ignora los inválidos y los repetidos", () => {
    const song = parseChordPro(
      [
        "{title: T}",
        "{youtube: https://youtu.be/dQw4w9WgXcQ}",
        "{youtube: https://www.youtube.com/watch?v=dQw4w9WgXcQ}",
        "{youtube: no es un enlace}",
        "{spotify: https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC}",
        "[C]Hola",
      ].join("\n"),
      "t",
    );
    expect(song.media?.map((m) => m.kind)).toEqual(["youtube", "spotify"]);
    expect(song.sections).toHaveLength(1);
  });

  it("sin directivas no hay `media`", () => {
    expect(parseChordPro("{title: T}\n[C]Hola", "t").media).toBeUndefined();
  });
});
