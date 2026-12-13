"use client";

import { useEffect, useRef, useState } from "react";
import {
  createWakeLockController,
  isWakeLockSupported,
  type WakeLockController,
  type WakeLockState,
} from "@/lib/wake-lock";

/**
 * Mantiene la pantalla encendida mientras `enabled` sea `true` y la pestaña esté visible. `supported` es `false` en
 * el servidor y en los navegadores sin Screen Wake Lock API.
 */
export function useWakeLock(enabled: boolean): WakeLockState & { supported: boolean } {
  const [state, setState] = useState<WakeLockState>({ active: false, failed: false });
  const [supported, setSupported] = useState(false);
  const controller = useRef<WakeLockController | null>(null);

  // Un único controlador por montaje: el bloqueo se libera al salir del Modo Atril.
  useEffect(() => {
    if (!isWakeLockSupported(navigator)) return;
    controller.current = createWakeLockController(navigator as never, document, setState);
    setSupported(true);
    return () => {
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);

  useEffect(() => {
    controller.current?.setEnabled(enabled);
  }, [enabled, supported]);

  return { ...state, supported };
}
