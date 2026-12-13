"use client";

import { useState } from "react";
import { Button, Card, SegmentedControl } from "@/components/ui";
import { PDF_FORMATS, pdfFilename, planBooklet, type PdfFormat } from "@/lib/pdf/booklet";
import { songCountLabel } from "@/lib/setlist-format";
import { useSetlists } from "@/lib/stores/setlists";
import { usePreferences } from "@/lib/stores/preferences";
import type { Song } from "@/lib/types";

const SCOPE_OPTIONS = [
  { value: "all", label: "Todas las alabanzas" },
  { value: "setlist", label: "Un listado" },
] as const;

type Status = { kind: "ok" | "error"; text: string } | null;

/** Catálogo completo, solo al exportar: no se incluye en la carga de /settings. */
async function fetchCatalog(): Promise<Song[]> {
  const res = await fetch("/api/songs");
  if (!res.ok) throw new Error(`Catálogo no disponible (${res.status})`);
  return (await res.json()) as Song[];
}

export function PdfExporter({ songCount }: { songCount: number }) {
  const [state] = useSetlists();
  const [prefs] = usePreferences();
  const [scope, setScope] = useState<"all" | "setlist">("all");
  const [setlistId, setSetlistId] = useState("");
  const [format, setFormat] = useState<PdfFormat>("full");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  // Sin elección todavía se propone el primero; pero si el setlist elegido desapareció (p. ej. una
  // restauración en otra pestaña), no se sustituye en silencio: hay que elegir de nuevo.
  const lostSelection = setlistId !== "" && !state.setlists.some((s) => s.id === setlistId);
  const selected = lostSelection ? undefined : (state.setlists.find((s) => s.id === setlistId) ?? state.setlists[0]);
  const canExport = scope === "all" ? songCount > 0 : !!selected && selected.entries.length > 0;

  async function handleDownload() {
    if (busy || !canExport) return;
    setBusy(true);
    setStatus(null);
    try {
      // Catálogo y jsPDF solo se descargan al exportar, no con la página de ajustes.
      const [songs, { renderBooklet }] = await Promise.all([fetchCatalog(), import("@/lib/pdf/render-booklet")]);
      const plan = planBooklet(songs, scope === "all" ? { kind: "all" } : { kind: "setlist", setlist: selected! });
      if (plan.entries.length === 0) {
        setStatus({ kind: "error", text: "Ninguna de las canciones elegidas está en el catálogo." });
        return;
      }
      const date = new Date();
      renderBooklet(plan, format, date, prefs).save(pdfFilename(plan.title, date));
      setStatus({ kind: "ok", text: `PDF generado (${songCountLabel(plan.entries.length)}).` });
    } catch {
      setStatus({ kind: "error", text: "No se pudo generar el PDF." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card role="region" aria-labelledby="heading-pdf" className="rounded-3xl p-5 sm:p-6 space-y-5">
      <div>
        <h2 id="heading-pdf" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          Exportar Cancionero en PDF
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Un solo PDF con <strong className="font-semibold text-slate-700 dark:text-slate-300">índice navegable</strong>{" "}
          para imprimir o leer sin conexión.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          1. ¿Qué canciones incluir?
        </p>
        <SegmentedControl aria-label="Canciones a incluir" options={SCOPE_OPTIONS} value={scope} onChange={setScope} />
        {scope === "all" ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Repertorio completo ordenado A–Z ({songCountLabel(songCount)}).
          </p>
        ) : state.setlists.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">Aún no tienes setlists. Crea uno en Setlists.</p>
        ) : (
          <div className="pt-1">
            <label htmlFor="pdf-setlist" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Setlist a exportar (respeta orden, tonos y capo):
            </label>
            <select
              id="pdf-setlist"
              value={selected?.id ?? ""}
              aria-describedby={lostSelection ? "pdf-setlist-lost" : undefined}
              onChange={(e) => setSetlistId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-amber-500"
            >
              {lostSelection && (
                <option value="" disabled>
                  Elige un setlist…
                </option>
              )}
              {state.setlists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({songCountLabel(s.entries.length)})
                </option>
              ))}
            </select>
            {lostSelection && (
              <p id="pdf-setlist-lost" role="alert" className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                El setlist que elegiste ya no existe. Elige otro para exportar.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          2. Formato de lectura del PDF
        </p>
        <SegmentedControl
          aria-label="Formato del PDF"
          options={PDF_FORMATS.map(({ value, label }) => ({ value, label }))}
          value={format}
          onChange={setFormat}
        />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {PDF_FORMATS.find((f) => f.value === format)?.hint}. Usa la notación y las alteraciones de tus preferencias de
          lectura.
        </p>
      </div>

      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
        <p role="status" aria-live="polite" className={status?.kind === "error" ? "text-xs font-semibold text-red-700 dark:text-red-400" : "text-xs font-semibold text-emerald-700 dark:text-emerald-400"}>
          {status?.text}
        </p>
        <Button onClick={handleDownload} disabled={!canExport || busy}>
          {busy ? "Generando…" : "Descargar PDF"}
        </Button>
      </div>
    </Card>
  );
}
