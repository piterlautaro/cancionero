"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Card, SegmentedControl } from "@/components/ui";
import { STORAGE_PREFIX } from "@/lib/keys";
import {
  backupFilename,
  applyImportPlan,
  createBackup,
  parseBackup,
  parseStoredValue,
  planImport,
  type ImportMode,
} from "@/lib/backup";
import { listKeys, readRaw, remove, takeSessionJSON, writeJSON, writeRaw, writeSessionJSON } from "@/lib/storage";

const MODE_OPTIONS = [
  { value: "merge", label: "Combinar" },
  { value: "replace", label: "Reemplazar" },
] as const;

/** Aviso que sobrevive a la recarga. Vive en sessionStorage, así que `listKeys` (localStorage) nunca lo incluye en un respaldo. */
const NOTICE_KEY = `${STORAGE_PREFIX}backup_notice`;

type Status = { kind: "ok" | "error"; text: string } | null;

/** Recarga de inmediato para que los stores relean el storage, conservando el aviso (o mostrándolo antes si no puede guardarse). */
function reloadWithNotice(notice: NonNullable<Status>) {
  if (!writeSessionJSON(NOTICE_KEY, notice)) window.alert(notice.text);
  window.location.reload();
}

export function BackupManager() {
  const [mode, setMode] = useState<ImportMode>("merge");
  const [status, setStatus] = useState<Status>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const noticeTaken = useRef(false);

  useEffect(() => {
    // sessionStorage solo existe en el cliente: se lee tras montar para no romper la hidratación.
    // StrictMode repite el efecto en desarrollo: el aviso se consume una sola vez por instancia.
    if (noticeTaken.current) return;
    noticeTaken.current = true;
    const notice = takeSessionJSON<Status>(NOTICE_KEY, null);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (notice) setStatus(notice);
  }, []);

  function handleExport() {
    const keys = listKeys(STORAGE_PREFIX);
    const backup = createBackup(keys.map((key) => [key, parseStoredValue(key, readRaw(key))] as const));
    if (Object.keys(backup.data).length === 0) {
      setStatus({ kind: "error", text: "No hay datos que respaldar todavía." });
      return;
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFilename();
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus({ kind: "ok", text: `Respaldo descargado (${Object.keys(backup.data).length} elementos).` });
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => setStatus({ kind: "error", text: "No se pudo leer el archivo." });
    reader.onload = () => {
      const parsed = parseBackup(typeof reader.result === "string" ? reader.result : "");
      if (!parsed.ok) {
        setStatus({ kind: "error", text: parsed.error });
        return;
      }
      if (mode === "replace" && !window.confirm("Se borrarán los datos actuales que no estén en el respaldo. ¿Continuar?")) {
        return;
      }
      const plan = planImport(listKeys(STORAGE_PREFIX), parsed.backup, mode);
      const result = applyImportPlan(plan, {
        readRaw,
        writeJSON,
        writeRaw,
        remove,
      });
      if (!result.ok) {
        if (result.stage === "remove") {
          // Las escrituras ya se hicieron: recargar para que los stores no pisen lo importado.
          reloadWithNotice({
            kind: "error",
            text: `Se importó el respaldo, pero no se pudieron borrar: ${result.removalFailed.join(", ")}.`,
          });
        } else if (result.rollbackFailed.length > 0) {
          // El storage puede quedar distinto de los stores: recargar para sincronizarlos.
          reloadWithNotice({
            kind: "error",
            text: `No se pudo guardar el respaldo y no se pudo restaurar: ${result.rollbackFailed.join(", ")}. Exporta tus datos y revisa el almacenamiento.`,
          });
        } else {
          setStatus({ kind: "error", text: "No se pudo guardar el respaldo (¿almacenamiento lleno?). No se cambió nada." });
        }
        return;
      }
      reloadWithNotice({ kind: "ok", text: `Respaldo importado (${Object.keys(plan.writes).length} elementos).` });
    };
    reader.readAsText(file);
  }

  return (
    <Card role="region" aria-labelledby="heading-backup" className="rounded-3xl p-5 sm:p-6 space-y-4">
      <div>
        <h2 id="heading-backup" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          Respaldo de Mis Datos
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tus setlists, preferencias y recientes se guardan localmente en este navegador. Descarga una copia para
          respaldar o pasar tus datos a otro dispositivo.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button variant="secondary" onClick={handleExport}>
          Exportar
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          Importar
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Archivo de respaldo"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <SegmentedControl aria-label="Modo de importación" options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        <strong className="text-slate-700 dark:text-slate-300">Combinar</strong> conserva tus datos y sobrescribe los del
        archivo; <strong className="text-slate-700 dark:text-slate-300">Reemplazar</strong> deja solo lo del archivo.
      </p>

      <p
        role="status"
        aria-live="polite"
        className={
          status?.kind === "error"
            ? "text-xs font-semibold text-red-700 dark:text-red-400"
            : "text-xs font-semibold text-emerald-700 dark:text-emerald-400"
        }
      >
        {status?.text}
      </p>
    </Card>
  );
}
