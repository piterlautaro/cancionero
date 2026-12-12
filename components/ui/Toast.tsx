"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cx } from "./cx";

/** Presentacional: la región `status` siempre está montada para que se anuncien los cambios. */
export function Toast({ message, className }: { message: string | null; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cx(
        // Vacío: sr-only mantiene la región en el árbol de accesibilidad sin dibujar nada.
        message
          ? "fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl flex items-center gap-2.5"
          : "sr-only",
        message && className,
      )}
    >
      {message && <span aria-hidden="true" className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
      <span>{message}</span>
    </div>
  );
}

type ToastApi = { showToast: (message: string) => void };
const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({
  children,
  durationMs = 2500,
}: {
  children: ReactNode;
  durationMs?: number;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = useCallback(
    (msg: string) => {
      clearTimeout(timer.current);
      setMessage(msg);
      timer.current = setTimeout(() => setMessage(null), durationMs);
    },
    [durationMs],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  const api = useMemo(() => ({ showToast }), [showToast]);

  return createElement(
    ToastContext.Provider,
    { value: api },
    children,
    createElement(Toast, { message }),
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast debe usarse dentro de <ToastProvider>");
  return ctx;
}
