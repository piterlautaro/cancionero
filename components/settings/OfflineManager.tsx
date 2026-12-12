"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Card } from "@/components/ui";
import { clearCacheStorage, describeClearResult, type CacheStorageLike } from "@/lib/offline";

type Status = { kind: "ok" | "error"; text: string } | null;

function getCacheStorage(): CacheStorageLike | undefined {
  try {
    return typeof window !== "undefined" && "caches" in window ? window.caches : undefined;
  } catch {
    return undefined;
  }
}

export function OfflineManager() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function handleUpdate() {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    // Solo Cache Storage: los datos del usuario (localStorage) no se tocan.
    const outcome = describeClearResult(await clearCacheStorage(getCacheStorage()));
    if (!mounted.current) return;
    setStatus({ kind: outcome.kind, text: outcome.text });
    if (outcome.reload) {
      window.location.reload();
    } else {
      setBusy(false);
    }
  }

  return (
    <Card role="region" aria-labelledby="heading-offline" className="rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 id="heading-offline" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Modo Offline y Sincronización
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Si se subieron canciones nuevas, pulsa actualizar: se limpia la caché de la app y se recarga. Tus setlists y
            ajustes no se borran.
          </p>
        </div>
        <Button variant="secondary" onClick={handleUpdate} disabled={busy} className="shrink-0">
          {busy ? "Actualizando…" : "Actualizar repertorio"}
        </Button>
      </div>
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
