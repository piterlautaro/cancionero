import { ExternalLinkIcon } from "@/components/icons";
import { resolveSongRequestUrl } from "@/lib/community";

export function CommunityRequest() {
  const href = resolveSongRequestUrl(process.env.NEXT_PUBLIC_SONG_REQUEST_URL);
  return (
    <section
      aria-labelledby="heading-community"
      className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent dark:from-amber-500/15 dark:via-slate-900 dark:to-slate-900 rounded-3xl border border-amber-500/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="space-y-1">
        <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-800 dark:text-amber-300">
          Repertorio Colaborativo
        </span>
        <h2 id="heading-community" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          ¿Falta alguna alabanza?
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Envía el nombre de la canción, artista y tonalidad en la que la tocan para agregarla al cancionero.
        </p>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-amber-500 hover:bg-amber-600 text-slate-900 shadow-sm shadow-amber-500/20 flex items-center justify-center gap-2 transition-colors shrink-0"
      >
        <span>Solicitar canción</span>
        <ExternalLinkIcon className="w-4 h-4" />
        <span className="sr-only">(se abre en una pestaña nueva)</span>
      </a>
    </section>
  );
}
