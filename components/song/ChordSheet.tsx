import { cx } from "@/components/ui/cx";
import type { Accidentals, Notation, Section, Song } from "@/lib/types";
import { displayChord, sectionTitle, segmentLine } from "./chord-sheet-layout";

export type ChordSheetProps = {
  /** Canción ya parseada. */
  song: Pick<Song, "sections">;
  notation?: Notation;
  accidentals?: Accidentals;
  /** Semitonos de transposición respecto al tono escrito. */
  semitones?: number;
  /** Traste del capo: los acordes se muestran como postura (transposición menos capo). */
  capo?: number;
  showChords?: boolean;
  /** Tamaño base del texto en px. */
  fontSizePx?: number;
  /** Recibe el acorde tal como está en la `Song` (sin transponer ni formatear). */
  onChordClick?: (chord: string) => void;
  className?: string;
};

/** Hoja de la canción: letra con cada acorde (botón `data-chord`) alineado sobre su sílaba. Solo presentación. */
export function ChordSheet({
  song,
  notation = "american",
  accidentals = "sharp",
  semitones = 0,
  capo = 0,
  showChords = true,
  fontSizePx = 16,
  onChordClick,
  className,
}: ChordSheetProps) {
  const display = { notation, accidentals, semitones, capo };
  return (
    <article className={cx("py-6 space-y-6", className)} style={{ fontSize: fontSizePx }}>
      {song.sections.map((section, si) => {
        const title = sectionTitle(section);
        const isTab = section.type === "tab";
        return (
          <section key={si} aria-label={title ?? undefined}>
            {title && (
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-500">
                {title}
              </h2>
            )}
            <div className={cx(section.type === "chorus" && "border-l-2 border-amber-600/60 pl-3")}>
              {isTab ? (
                // Un único `pre` por bloque: todas las cuerdas se desplazan juntas y mantienen las columnas.
                <pre className="font-mono text-[0.85em] leading-snug overflow-x-auto no-scrollbar">
                  {section.lines.map((line) => line.lyrics).join("\n")}
                </pre>
              ) : (
                section.lines.map((line, li) => (
                  <SheetLine
                    key={li}
                    line={line}
                    display={display}
                    showChords={showChords}
                    onChordClick={onChordClick}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </article>
  );
}

type SheetLineProps = {
  line: Section["lines"][number];
  display: Parameters<typeof displayChord>[1];
  showChords: boolean;
  onChordClick?: (chord: string) => void;
};

function SheetLine({ line, display, showChords, onChordClick }: SheetLineProps) {
  const withChords = showChords && line.chords.length > 0;
  if (!withChords) {
    // Línea vacía = separación entre estrofas; sin acordes visibles solo queda la letra.
    return <p className="whitespace-pre-wrap leading-relaxed min-h-[1.5em]">{line.lyrics}</p>;
  }
  const lyricsOnly = line.lyrics.trim() === "";
  return (
    <p className={cx("flex flex-wrap items-end whitespace-pre-wrap", lyricsOnly ? "gap-x-3 leading-normal" : "leading-tight")}>
      {segmentLine(line)
        // Solo acordes (intros, interludios): sin fila de letra. Con ella, los espacios entre acordes miden más que el
        // texto vacío del último segmento y el último acorde quedaba más abajo que los demás.
        .filter((seg) => !lyricsOnly || seg.chord !== null)
        .map((seg, i) => (
        <span key={i} className="inline-flex flex-col">
            <span className="h-[max(1.6em,1.5rem)] flex items-end">
              {seg.chord !== null && (
                <button
                  type="button"
                  data-chord={seg.chord}
                  onClick={() => onChordClick?.(seg.chord!)}
                  className="inline-flex min-h-6 min-w-6 items-center font-mono font-bold text-amber-700 dark:text-amber-400 pl-0.5 pr-2 rounded hover:bg-amber-100 dark:hover:bg-amber-900/40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500 cursor-pointer"
                >
                  {displayChord(seg.chord, display)}
                </button>
              )}
            </span>
            {!lyricsOnly && <span className="min-h-[1.2em]">{seg.text}</span>}
        </span>
      ))}
    </p>
  );
}
