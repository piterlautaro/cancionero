import Link from "next/link";
import { ThemeToggle } from "../ThemeToggle";
import { XIcon } from "../icons";

export type LiveMinimalHeaderProps = {
  /** Texto de progreso, p. ej. «1 de 5 · Domingo AM». */
  progressLabel?: string;
  /** Título de la canción actual. */
  title?: string;
  /** Destino del botón «Salir». */
  exitHref?: string;
  onPrev?: () => void;
  onNext?: () => void;
  /** Abre el cajón con la lista del servicio. */
  onOpenList?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  /** «Mantener pantalla encendida». Si se omite no se muestra el botón (p. ej. navegador sin Wake Lock). */
  wakeLock?: {
    pressed: boolean;
    /** La pantalla se está manteniendo encendida de verdad ahora mismo. */
    active: boolean;
    /** El navegador rechazó la última petición. */
    failed: boolean;
    onToggle: () => void;
  };
};

const navBtn =
  "cursor-pointer p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-500 disabled:opacity-30 disabled:pointer-events-none transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500";

const Chevron = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

/**
 * Encabezado libre de distracciones del Modo Atril: Salir · Anterior | canción actual | Siguiente · tema.
 * Presentacional: el progreso, el título y las acciones llegan por props (los conecta P-E2).
 */
export function LiveMinimalHeader({
  progressLabel = "Modo Atril",
  title = "Sin canción",
  exitHref = "/setlists",
  onPrev,
  onNext,
  onOpenList,
  canPrev = false,
  canNext = false,
  wakeLock,
}: LiveMinimalHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link
          href={exitHref}
          title="Salir del Modo Atril"
          className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors shrink-0"
        >
          <XIcon className="w-4 h-4" />
          <span className="hidden sm:inline">Salir</span>
          <span className="sr-only sm:hidden">Salir del Modo Atril</span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 justify-center">
          <button type="button" className={navBtn} title="Canción anterior" aria-label="Canción anterior" onClick={onPrev} disabled={!canPrev}>
            <Chevron className="w-4 h-4" d="M15 19l-7-7 7-7" />
          </button>

          <button
            type="button"
            onClick={onOpenList}
            disabled={!onOpenList}
            aria-haspopup="dialog"
            className="cursor-pointer px-3 py-1 rounded-xl enabled:hover:bg-slate-100 dark:enabled:hover:bg-slate-800/80 text-center min-w-0 transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
          >
            <span className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
              <span>{progressLabel}</span>
              <Chevron className="w-3.5 h-3.5 text-slate-400 group-enabled:group-hover:text-amber-500 transition-colors" d="M19 9l-7 7-7-7" />
            </span>
            <h1 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">{title}</h1>
          </button>

          <button type="button" className={navBtn} title="Siguiente canción" aria-label="Siguiente canción" onClick={onNext} disabled={!canNext}>
            <Chevron className="w-4 h-4" d="M9 5l7 7-7 7" />
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {wakeLock && (
            <button
              type="button"
              aria-pressed={wakeLock.pressed}
              onClick={wakeLock.onToggle}
              title={
                !wakeLock.pressed
                  ? "Mantener pantalla encendida"
                  : wakeLock.failed
                    ? "No se pudo mantener la pantalla encendida"
                    : wakeLock.active
                      ? "Mantener pantalla encendida"
                      : "Activado, pero el navegador no mantiene la pantalla encendida ahora mismo"
              }
              aria-label="Mantener pantalla encendida"
              className={`cursor-pointer p-2 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500 ${
                wakeLock.pressed
                  ? wakeLock.failed
                    ? "text-red-600 bg-red-500/10 dark:text-red-400"
                    : wakeLock.active
                      ? "text-amber-700 bg-amber-500/15 dark:text-amber-400"
                      : // Activado pero sin bloqueo vigente (p. ej. el navegador lo revocó): contorno, sin relleno.
                        "text-amber-700 ring-1 ring-inset ring-amber-500/60 dark:text-amber-400"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </button>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
