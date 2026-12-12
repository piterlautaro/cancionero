import type { ChordShape } from "@/data/chord-shapes";
import { getChordDiagram } from "@/lib/chords/shapes";
import { chordDiagramLabel } from "@/lib/chords/diagram-label";
import { cx } from "@/components/ui/cx";

export type ChordDiagramProps = {
  /** Nombre a mostrar del acorde (ya formateado en la notación elegida). */
  name: string;
  /** Forma a dibujar; la resuelve quien llama (`getChordShape`). */
  shape: ChordShape;
  className?: string;
};

/** Diagrama de guitarra en SVG. Solo dibuja la geometría de `getChordDiagram`; sin estado. */
export function ChordDiagram({ name, shape, className }: ChordDiagramProps) {
  const d = getChordDiagram(shape);
  const label = chordDiagramLabel(name, shape);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${d.width} ${d.height}`}
      className={cx("h-auto w-[175px] max-w-full text-slate-700 dark:text-slate-300", className)}
    >
      <title>{label}</title>
      {d.hasNut ? (
        <line
          {...d.nut}
          stroke="currentColor"
          strokeWidth={4.5}
          strokeLinecap="round"
        />
      ) : (
        <line {...d.nut} stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.5} />
      )}
      {d.baseFretLabel ? (
        <text
          x={d.baseFretLabel.x}
          y={d.baseFretLabel.y}
          textAnchor="end"
          fontSize={11}
          fontFamily="monospace"
          fontWeight="bold"
          className="fill-amber-600 dark:fill-amber-400"
        >
          {d.baseFretLabel.text}
        </text>
      ) : null}
      {d.fretLines.map((l, i) => (
        <line key={`f${i}`} {...l} stroke="currentColor" strokeOpacity={0.3} strokeWidth={1.5} />
      ))}
      {d.stringLines.map((l, i) => (
        <line key={`s${i}`} {...l} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
      ))}
      {d.markers.map((m) => {
        if (m.kind === "muted")
          return (
            <text
              key={`m${m.string}`}
              x={m.x}
              y={m.y + 4}
              textAnchor="middle"
              fontSize={12}
              fontFamily="monospace"
              className="fill-red-500"
            >
              ×
            </text>
          );
        if (m.kind === "open")
          return (
            <circle
              key={`m${m.string}`}
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            />
          );
        return (
          <circle
            key={`m${m.string}`}
            cx={m.x}
            cy={m.y}
            r={m.r}
            className="fill-amber-500"
          />
        );
      })}
    </svg>
  );
}
