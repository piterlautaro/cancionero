"use client";

import { useSaveFailure } from "@/lib/save-status";
import { cx } from "@/components/ui/cx";

/** Texto del aviso cuando una escritura en el almacenamiento del navegador falló. */
export const STORAGE_WARNING_TEXT =
  "No se pudo guardar tu último cambio en este navegador (almacenamiento lleno o bloqueado). Se mantiene mientras no cierres ni recargues la pestaña; exporta tus datos desde Ajustes para no perderlos.";

/**
 * Presentacional: el aviso en sí. Va dentro de un `aside` con nombre para que nunca quede fuera de un landmark (el
 * Modo Atril no tiene `main` alrededor) y el `role="alert"` interior lo anuncia en cuanto aparece.
 */
export function StorageWarningView({ show, className }: { show: boolean; className?: string }) {
  if (!show) return null;
  return (
    <aside aria-label="Aviso de almacenamiento" className={className}>
      <div
        role="alert"
        className={cx(
          "rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900",
          "dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200",
        )}
      >
        {STORAGE_WARNING_TEXT}
      </div>
    </aside>
  );
}

/** Aviso global: aparece mientras alguna clave tenga su última escritura sin guardar y se quita al guardar de nuevo. */
export function StorageWarning({ className }: { className?: string }) {
  return <StorageWarningView show={useSaveFailure()} className={className} />;
}
