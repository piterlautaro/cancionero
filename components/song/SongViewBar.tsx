import { cx } from "@/components/ui/cx";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { MAX_CAPO_FRET } from "@/lib/chords/capo";
import { FONT_SIZE_IDS } from "@/lib/reading-preferences";
import {
  formatSemitones,
  toneOptions,
  type SongViewMode,
} from "@/lib/song-view";

export type SongViewBarProps = {
  semitones: number;
  capo: number;
  /** Traste más alto que ofrece el selector (7 como mínimo; más si la canción trae un capo mayor). */
  maxCapo?: number;
  view: SongViewMode;
  showChords: boolean;
  fontSizeId: string;
  /** Tono en el que quedaría la canción con esa transposición (`null` si no tiene tono); se muestra en cada opción. */
  keyForSemitones?: (semitones: number) => string | null;
  /** Trastes recomendados por `analyzeCapoOptions`. */
  recommendedCapos?: readonly number[];
  onSemitonesChange: (semitones: number) => void;
  onCapoChange: (fret: number) => void;
  onViewChange: (view: SongViewMode) => void;
  onToggleChords: () => void;
  onStepFont: (dir: 1 | -1) => void;
  /** Distancia al borde inferior. Por defecto deja sitio a la navegación móvil; el Modo Atril no la tiene. */
  bottomClass?: string;
  className?: string;
};

const VIEW_OPTIONS = [
  { value: "full", label: "Completa" },
  { value: "compact", label: "Compacta" },
] as const;

const STEP_BTN =
  "h-8 min-w-8 px-2 rounded-lg text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500";

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1 shrink-0">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </span>
      {children}
    </div>
  );
}

/** Barra flotante de lectura: transposición, capo, fuente, acordes y vista. Solo presentación. */
export function SongViewBar({
  semitones,
  capo,
  maxCapo = MAX_CAPO_FRET,
  view,
  showChords,
  fontSizeId,
  keyForSemitones,
  recommendedCapos = [],
  onSemitonesChange,
  onCapoChange,
  onViewChange,
  onToggleChords,
  onStepFont,
  bottomClass = "bottom-20 md:bottom-3",
  className,
}: SongViewBarProps) {
  const fontIndex = FONT_SIZE_IDS.indexOf(fontSizeId as (typeof FONT_SIZE_IDS)[number]);
  const compact = view === "compact";
  // Trastes 0–7 más, aparte, el capo de la canción si lo supera (sin enumerar hasta su valor).
  const capoOptions = Array.from({ length: MAX_CAPO_FRET + 1 }, (_, fret) => fret);
  for (const extra of [maxCapo, capo]) {
    if (extra > MAX_CAPO_FRET && !capoOptions.includes(extra)) capoOptions.push(extra);
  }
  return (
    <div
      role="toolbar"
      aria-label="Opciones de lectura"
      className={cx(
        "fixed inset-x-3 z-40 mx-auto max-w-3xl",
        bottomClass,
        "flex items-center gap-4 overflow-x-auto no-scrollbar rounded-2xl px-3 py-2",
        "bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-slate-800",
        className,
      )}
    >
      <Group label="Tono">
        <select
          aria-label="Tono"
          value={semitones}
          onChange={(e) => onSemitonesChange(Number(e.target.value))}
          className="h-8 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
        >
          {toneOptions(semitones).map((n) => {
            const key = keyForSemitones?.(n);
            return (
              <option key={n} value={n}>
                {n === 0 ? "0 (original)" : formatSemitones(n)}
                {key ? ` · ${key}` : ""}
              </option>
            );
          })}
        </select>
      </Group>

      <Group label="Capo">
        <select
          aria-label="Capo"
          value={capo}
          onChange={(e) => onCapoChange(Number(e.target.value))}
          className="h-8 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
        >
          {capoOptions.map((fret) => (
            <option key={fret} value={fret}>
              {fret === 0 ? "Sin capo" : `Capo ${fret}`}
              {recommendedCapos.includes(fret) ? " ★" : ""}
            </option>
          ))}
        </select>
      </Group>

      <Group label="Fuente">
        <button
          type="button"
          aria-label="Reducir tamaño de letra"
          className={STEP_BTN}
          disabled={fontIndex <= 0}
          onClick={() => onStepFont(-1)}
        >
          A−
        </button>
        <button
          type="button"
          aria-label="Aumentar tamaño de letra"
          className={STEP_BTN}
          disabled={fontIndex === FONT_SIZE_IDS.length - 1}
          onClick={() => onStepFont(1)}
        >
          A+
        </button>
      </Group>

      <button
        type="button"
        aria-pressed={showChords && !compact}
        disabled={compact}
        onClick={onToggleChords}
        className={cx(
          "h-8 shrink-0 rounded-lg px-3 text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
          "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500",
          showChords && !compact
            ? "bg-amber-500 text-slate-900"
            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
        )}
      >
        Acordes
      </button>

      <SegmentedControl
        aria-label="Vista"
        options={VIEW_OPTIONS}
        value={view}
        onChange={onViewChange}
        className="shrink-0"
      />
    </div>
  );
}
