import { ChordDiagram } from "@/components/chords";
import { Modal } from "@/components/ui/Modal";
import { chordPopoverModel, type ChordPopoverOptions } from "./chord-popover-model";

export type ChordPopoverProps = Partial<ChordPopoverOptions> & {
  /** Acorde tal como está en la `Song` (el que entrega `onChordClick`); `null` = cerrado. */
  chord: string | null;
  onClose: () => void;
};

/** Popover con el diagrama de un acorde: acorde real y postura que se pisa (con capo). Solo presentación. */
export function ChordPopover({
  chord,
  onClose,
  semitones = 0,
  capo = 0,
  notation = "american",
  accidentals = "sharp",
}: ChordPopoverProps) {
  if (chord === null) return null;
  const m = chordPopoverModel(chord, { semitones, capo, notation, accidentals });
  return (
    <Modal open onClose={onClose} title={m.name} description={m.spokenName} className="sm:max-w-xs">
      <div className="flex flex-col items-center gap-3 px-5 pb-6">
        {m.capoLabel && (
          <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">{m.capoLabel}</p>
        )}
        {m.shape ? (
          <>
            <ChordDiagram name={m.diagramName} shape={m.shape} />
            <p className="text-xs text-slate-500 dark:text-slate-400">{m.shape.type}</p>
            {m.bassNote && (
              <p className="text-xs text-center text-amber-700 dark:text-amber-400">
                Forma de {m.diagramName} (sin bajo): toca {m.bassNote} como nota más grave.
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No hay diagrama disponible para {m.shapeName}.
          </p>
        )}
      </div>
    </Modal>
  );
}
