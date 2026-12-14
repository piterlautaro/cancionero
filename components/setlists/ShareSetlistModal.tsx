"use client";

import { useState } from "react";
import { Modal } from "@/components/ui";
import { shareMessage, whatsappShareHref } from "@/lib/setlist-share";

export type ShareSetlistModalProps = {
  open: boolean;
  onClose: () => void;
  name: string;
  /** Enlace absoluto del setlist compartido. */
  url: string;
};

const ACTION =
  "w-full inline-flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl text-base font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500";

/** Modal «Compartir setlist»: WhatsApp o copiar enlace, con botones grandes pensados para el móvil. Sin acceso a stores. */
export function ShareSetlistModal({ open, onClose, name, url }: ShareSetlistModalProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const close = () => {
    setStatus("idle");
    onClose();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Compartir setlist"
      description={shareMessage(name, url).split(" Ábrela")[0]}
    >
      <div className="space-y-3">
        <a
          href={whatsappShareHref(name, url)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${ACTION} bg-emerald-700 hover:bg-emerald-800 text-white`}
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12.04 2a9.9 9.9 0 00-8.43 15.08L2 22l5.07-1.58A9.9 9.9 0 1012.04 2zm5.8 14.1c-.25.69-1.43 1.32-1.97 1.37-.5.05-1.13.07-1.82-.11a16.6 16.6 0 01-1.65-.61c-2.9-1.25-4.78-4.17-4.92-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.78-.36h.55c.18 0 .42-.07.66.5.25.6.84 2.07.91 2.22.07.15.12.32.02.51-.1.2-.15.32-.3.49l-.44.52c-.15.14-.3.3-.13.59.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.3 2.35 1.45.29.14.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.14.49.22.56.34.07.12.07.7-.18 1.39z" />
          </svg>
          Compartir por WhatsApp
        </a>
        <button
          type="button"
          onClick={copy}
          className={`${ACTION} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600`}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copiar enlace
        </button>
        <p role="status" aria-live="polite" className="min-h-5 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
          {status === "copied" && "Enlace copiado"}
          {status === "failed" && "No se pudo copiar. Copia el enlace manualmente."}
        </p>
        {status === "failed" && (
          <input
            readOnly
            value={url}
            aria-label="Enlace del setlist"
            onFocus={(e) => e.currentTarget.select()}
            className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          />
        )}
      </div>
    </Modal>
  );
}
