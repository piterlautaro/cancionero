import { cx } from "@/components/ui/cx";
import { compactProgressions } from "@/lib/chordpro/compact";
import { compactReference } from "@/lib/pdf/song-layout";
import type { Accidentals, Notation, Song } from "@/lib/types";
import { displayChord, sectionTitle } from "./chord-sheet-layout";

export type CompactChordMapProps = {
  /** Canción ya parseada. */
  song: Pick<Song, "sections">;
  notation?: Notation;
  accidentals?: Accidentals;
  /** Semitonos de transposición respecto al tono escrito. */
  semitones?: number;
  /** Traste del capo: los acordes se muestran como postura (transposición menos capo). */
  capo?: number;
  /** Tamaño base del texto en px. */
  fontSizePx?: number;
  /** Recibe el acorde tal como está en la `Song` (sin transponer ni formatear), igual que `ChordSheet`. */
  onChordClick?: (chord: string) => void;
  className?: string;
};

/** Mapa de acordes: por sección, una referencia corta de la letra y la progresión de cada línea. Solo presentación. */
export function CompactChordMap({
  song,
  notation = "american",
  accidentals = "sharp",
  semitones = 0,
  capo = 0,
  fontSizePx = 16,
  onChordClick,
  className,
}: CompactChordMapProps) {
  const display = { notation, accidentals, semitones, capo };
  return (
    <article className={cx("py-6 space-y-5", className)} style={{ fontSize: fontSizePx }}>
      {song.sections.map((section, si) => {
        const title = sectionTitle(section);
        const reference = compactReference(section);
        const hint =
          section.type === "tab" ? "Tablatura" : reference || (section.type === "instrumental" ? "Instrumental" : "");
        const progressions = section.type === "tab" ? [] : compactProgressions(section);
        return (
          <section key={si} aria-label={title ?? undefined}>
            {(title || hint) && (
              <h2 className="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-xs">
                {title && (
                  <span className="font-bold uppercase tracking-wide text-amber-700 dark:text-amber-500">{title}</span>
                )}
                {hint && <span className="italic text-slate-500 dark:text-slate-400">({hint})</span>}
              </h2>
            )}
            {progressions.map((chords, pi) => (
              <p key={pi} className="flex flex-wrap items-center gap-x-1 leading-loose font-mono font-bold">
                {chords.map((chord, ci) => (
                  <span key={ci} className="inline-flex items-center gap-1">
                    {ci > 0 && (
                      <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                        -
                      </span>
                    )}
                    <button
                      type="button"
                      data-chord={chord}
                      onClick={() => onChordClick?.(chord)}
                      className="inline-flex min-h-6 min-w-6 items-center justify-center rounded px-1.5 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500 cursor-pointer"
                    >
                      {displayChord(chord, display)}
                    </button>
                  </span>
                ))}
              </p>
            ))}
          </section>
        );
      })}
    </article>
  );
}
