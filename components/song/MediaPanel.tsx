import { cx } from "@/components/ui/cx";
import type { MediaLink, Song } from "@/lib/types";

export type MediaPanelProps = {
  media: NonNullable<Song["media"]>;
  className?: string;
};

function SpotifyFrame({ link, title }: { link: MediaLink; title: string }) {
  // Las pistas y episodios usan el reproductor compacto; álbumes, listas y artistas, el alto.
  const compact = link.id.startsWith("track/") || link.id.startsWith("episode/");
  return (
    <iframe
      src={link.embedUrl}
      title={title}
      loading="lazy"
      allow="encrypted-media; clipboard-write"
      className={cx("w-full rounded-xl border-0", compact ? "h-[152px]" : "h-[352px]")}
    />
  );
}

const HEADING = "text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-500";

/** Vídeos de YouTube y reproductores de Spotify de la canción. Solo presentación; no se usa en el Modo Atril. */
export function MediaPanel({ media, className }: MediaPanelProps) {
  if (media.length === 0) return null;
  const videos = media.filter((m) => m.kind === "youtube");
  const music = media.filter((m) => m.kind === "spotify");
  return (
    <aside aria-label="Videos y música" className={cx("space-y-6", className)}>
      {videos.length > 0 && (
        <section aria-labelledby="media-videos" className="space-y-3">
          <h2 id="media-videos" className={HEADING}>
            Videos
          </h2>
          {videos.map((v, i) => (
            <iframe
              key={v.href}
              src={v.embedUrl}
              title={videos.length > 1 ? `Video de YouTube ${i + 1}` : "Video de YouTube"}
              loading="lazy"
              allow="accelerometer; encrypted-media; picture-in-picture"
              allowFullScreen
              className="aspect-video w-full rounded-xl border-0 bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </section>
      )}
      {music.length > 0 && (
        <section aria-labelledby="media-music" className="space-y-3">
          <h2 id="media-music" className={HEADING}>
            Spotify
          </h2>
          {music.map((m, i) => (
            <SpotifyFrame key={m.href} link={m} title={music.length > 1 ? `Spotify ${i + 1}` : "Spotify"} />
          ))}
        </section>
      )}
    </aside>
  );
}
