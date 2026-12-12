"use client";

import { Card, SegmentedControl } from "@/components/ui";
import {
  ACCIDENTAL_OPTIONS,
  FONT_SIZE_OPTIONS,
  NOTATION_OPTIONS,
  ROLE_OPTIONS,
  fontSizePx,
  type FontSizeId,
  previewChords,
} from "@/lib/reading-preferences";
import { usePreferences } from "@/lib/stores/preferences";

type RowProps = { title: string; hint: string; children: React.ReactNode };

function Row({ title, hint, children }: RowProps) {
  return (
    <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      </div>
      <div className="self-start sm:self-auto">{children}</div>
    </div>
  );
}

export function ReadingPreferences() {
  const [prefs, update] = usePreferences();
  const chords = previewChords(prefs);

  return (
    <Card role="region" aria-labelledby="heading-prefs" className="rounded-3xl p-5 sm:p-6 space-y-4">
      <div>
        <h2 id="heading-prefs" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          Preferencias de Lectura
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Valores predeterminados al abrir cualquier alabanza. Se guardan en este dispositivo.
        </p>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        <Row title="Perfil predeterminado" hint="Define si las canciones abren con acordes o solo letra">
          <SegmentedControl
            aria-label="Perfil predeterminado"
            options={ROLE_OPTIONS}
            value={prefs.role}
            onChange={(role) => update({ role })}
          />
        </Row>
        <Row title="Sistema de cifrado" hint="Nomenclatura visual de los acordes">
          <SegmentedControl
            aria-label="Sistema de cifrado"
            mono
            options={NOTATION_OPTIONS}
            value={prefs.notation}
            onChange={(notation) => update({ notation })}
          />
        </Row>
        <Row title="Alteraciones al transponer" hint="Útil para vientos o teclados (ej. Bb en lugar de A#)">
          <SegmentedControl
            aria-label="Alteraciones al transponer"
            mono
            options={ACCIDENTAL_OPTIONS}
            value={prefs.accidentals}
            onChange={(accidentals) => update({ accidentals })}
          />
        </Row>
        <Row title="Tamaño base del texto" hint="Tamaño inicial de la letra y los acordes">
          <SegmentedControl
            aria-label="Tamaño base del texto"
            options={FONT_SIZE_OPTIONS}
            value={prefs.baseFontSize as FontSizeId}
            onChange={(baseFontSize) => update({ baseFontSize })}
          />
        </Row>
      </div>

      <div
        className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4"
        style={{ fontSize: fontSizePx(prefs.baseFontSize) }}
        aria-live="polite"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
          Vista previa (transpuesto +1)
        </p>
        <p className="font-mono font-bold text-amber-700 dark:text-amber-400">{chords.join("  ")}</p>
        <p className="text-slate-700 dark:text-slate-300">Grande es tu fidelidad</p>
      </div>
    </Card>
  );
}
