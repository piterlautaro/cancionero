"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getDeferredPrompt, setDeferredPrompt, subscribeDeferredPrompt } from "@/components/pwa/installPrompt";
import { Button, Card } from "@/components/ui";
import { getInstallMode, isMobileDevice, type DeviceInfo, type InstallMode } from "@/lib/pwa";

const MANUAL_HELP: Record<Exclude<InstallMode, "prompt">, string> = {
  "ios-manual": "En Safari toca el botón Compartir y elige «Añadir a pantalla de inicio».",
  manual: "Abre el menú del navegador (⋮) y elige «Instalar app» o «Añadir a pantalla de inicio».",
};

type Env = { device: DeviceInfo; installed: boolean };

function readEnv(): Env {
  const device = { userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints ?? 0 };
  const installed =
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return { device, installed };
}

/** Instalar como app (PWA). Solo se muestra en smartphones y tabletas, y no si ya está instalada. */
export function InstallApp() {
  const [env, setEnv] = useState<Env | null>(null);
  const [hint, setHint] = useState(false);
  const prompt = useSyncExternalStore(subscribeDeferredPrompt, getDeferredPrompt, () => null);

  // La detección usa navigator: se hace tras montar para no desajustar la hidratación.
  useEffect(() => setEnv(readEnv()), []);

  if (!env || env.installed || !isMobileDevice(env.device)) return null;

  const mode = getInstallMode(env.device, prompt !== null);

  async function handleInstall() {
    if (!prompt) {
      setHint(true);
      return;
    }
    setDeferredPrompt(null); // el aviso solo se puede usar una vez
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setHint(true);
    }
  }

  return (
    <Card role="region" aria-labelledby="heading-install" className="rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 id="heading-install" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Instalar la app
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Añade Listado de Alabanzas a tu pantalla de inicio: se abre a pantalla completa y funciona sin conexión.
          </p>
        </div>
        <Button onClick={handleInstall} className="shrink-0">
          Descargar app
        </Button>
      </div>
      {hint && mode !== "prompt" && (
        <p role="status" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {MANUAL_HELP[mode]}
        </p>
      )}
    </Card>
  );
}
