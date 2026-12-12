"use client";

import {
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { XIcon } from "../icons";
import { cx } from "./cx";
import { FOCUSABLE_SELECTOR, nextFocusIndex } from "./focus";
import { IconButton } from "./IconButton";

export type DialogVariant = "modal" | "drawer";

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  /** Título accesible (`aria-labelledby`). */
  title: ReactNode;
  /** Texto de apoyo opcional (`aria-describedby`). */
  description?: ReactNode;
  /** Pie opcional, p. ej. botones de acción. */
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Si es false, ni Esc ni el clic en el overlay cierran (el botón de cierre sigue). */
  dismissible?: boolean;
};

type BaseProps = DialogProps & { variant: DialogVariant };

const noopSubscribe = () => () => {};

/** true solo en el cliente, sin desajuste de hidratación. */
function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

// Diálogos abiertos, identificados por un ticket que crece en orden de render
// (el padre se renderiza antes que su hijo, sin depender del orden de los efectos).
// Solo el de ticket mayor reacciona a Esc y atrapa el foco.
const open_: Set<number> = new Set();
let ticketCounter = 0; // monótono: nunca se reinicia, así los tickets no colisionan
// Último disparador externo conocido, para un diálogo que sustituye a otro en el mismo commit.
let lastTrigger: HTMLElement | null = null;
const isTopTicket = (t: number) => t === Math.max(...open_);
let lockCount = 0;
let prevOverflow = "";

function lockScroll() {
  if (lockCount++ === 0) {
    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
}
function unlockScroll() {
  if (--lockCount === 0) document.body.style.overflow = prevOverflow;
}

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.closest("[inert]") && !el.matches(":disabled") && el.getClientRects().length > 0,
  );
}

const PANEL: Record<DialogVariant, string> = {
  modal:
    "w-full sm:max-w-md max-h-[90dvh] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800",
  drawer:
    "w-full max-w-sm h-full sm:rounded-none border-l border-slate-200 dark:border-slate-800",
};

const WRAPPER: Record<DialogVariant, string> = {
  modal: "items-end sm:items-center justify-center p-0 sm:p-4",
  drawer: "items-stretch justify-end",
};

export function Dialog({
  variant,
  open,
  onClose,
  title,
  description,
  footer,
  children,
  className,
  dismissible = true,
}: BaseProps) {
  const isClient = useIsClient();
  const panelRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const descId = `${id}-desc`;
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);
  const pressedOnOverlay = useRef(false);
  const releasedOnOverlay = useRef(false);
  const ticket = useRef(0);

  // Ticket asignado durante el render: el orden padre → hijo es el del árbol React.
  // Solo se asigna (nunca se pone a cero) en render: un render descartado no debe alterarlo.
  if (open && ticket.current === 0) ticket.current = ++ticketCounter;
  useLayoutEffect(() => {
    if (!open) ticket.current = 0;
  }, [open]);

  // Disparador externo: se captura en un layout effect, que corre antes de cualquier efecto
  // pasivo (si padre e hijo abren en el mismo commit, el hijo enfoca su panel primero).
  const triggerRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!open) {
      triggerRef.current = null;
      return;
    }
    const active = document.activeElement as HTMLElement | null;
    // Con foco en body (el diálogo anterior se desmontó en este commit) heredamos su disparador.
    const hasFocus = active && active !== document.body;
    triggerRef.current = hasFocus ? active : lastTrigger?.isConnected ? lastTrigger : null;
    if (hasFocus) lastTrigger = active;
  }, [open]);

  useEffect(() => {
    onCloseRef.current = onClose;
    dismissibleRef.current = dismissible;
  });

  useEffect(() => {
    // Espera al portal: con `open` inicial true, el panel aún no existe en la hidratación.
    if (!open || !isClient) return;
    const me = ticket.current;
    const trigger = triggerRef.current;
    open_.add(me);
    lockScroll();

    const panel = panelRef.current;
    if (panel) (focusables(panel)[0] ?? panel).focus();

    const isTop = () => isTopTicket(me);

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isTop()) return;
      if (e.key === "Escape" && dismissibleRef.current) {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    // Si el foco escapa del panel (p. ej. por programa), lo devolvemos.
    const onFocusIn = (e: FocusEvent) => {
      if (isTop() && panel && !panel.contains(e.target as Node)) {
        (focusables(panel)[0] ?? panel).focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      open_.delete(me);
      // Si no queda ningún diálogo (ni un sustituto que se registre en este mismo flush),
      // olvidamos el último disparador para no restaurar foco a un elemento ajeno.
      if (open_.size === 0) {
        queueMicrotask(() => {
          if (open_.size === 0) lastTrigger = null;
        });
      }
      unlockScroll();
      // Devuelve el foco al disparador si sigue en el documento.
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open, isClient]);

  if (!open || !isClient) return null;

  const trapTab = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const panel = panelRef.current;
    // Eventos de un diálogo hijo (portal) burbujean por el árbol React: no son de este panel.
    if (!panel || !panel.contains(e.target as Node)) return;
    const items = focusables(panel);
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next = nextFocusIndex(items.length, current, e.shiftKey);
    if (next === null) return;
    e.preventDefault();
    (items[next] ?? panel).focus();
  };

  // Cierra solo si el gesto empezó y terminó en el overlay (no al arrastrar una selección).
  const onOverlayMouseDown = (e: ReactMouseEvent) => {
    pressedOnOverlay.current = e.target === e.currentTarget;
    releasedOnOverlay.current = false;
  };
  const onOverlayMouseUp = (e: ReactMouseEvent) => {
    releasedOnOverlay.current = e.target === e.currentTarget;
  };
  const onOverlayClick = (e: ReactMouseEvent) => {
    if (
      dismissible &&
      pressedOnOverlay.current &&
      releasedOnOverlay.current &&
      e.target === e.currentTarget
    ) {
      onClose();
    }
    pressedOnOverlay.current = false;
    releasedOnOverlay.current = false;
  };

  return createPortal(
    <div
      // El orden de los portales en el DOM no sigue al del árbol: el z-index por ticket
      // garantiza que el diálogo que controla el teclado (el superior) sea también el visible.
      style={{ zIndex: 50 + ticket.current }}
      className={cx("fixed inset-0 flex bg-slate-950/60 backdrop-blur-xs", WRAPPER[variant])}
      onMouseDown={onOverlayMouseDown}
      onMouseUp={onOverlayMouseUp}
      onClick={onOverlayClick}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        onKeyDown={trapTab}
        className={cx(
          "flex flex-col bg-white dark:bg-slate-900 shadow-xl outline-none",
          PANEL[variant],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-3 p-5 pb-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold text-slate-900 dark:text-white">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-xs text-slate-500 dark:text-slate-400">
                {description}
              </p>
            )}
          </div>
          <IconButton aria-label="Cerrar" title="Cerrar" onClick={onClose}>
            <XIcon className="w-5 h-5" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && (
          <div className="p-5 pt-3 border-t border-slate-100 dark:border-slate-800">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
