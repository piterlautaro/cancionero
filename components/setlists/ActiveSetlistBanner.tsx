import Link from "next/link";
import { songCountLabel } from "@/lib/setlist-format";
import { songHref } from "@/components/songs/format";

export type ActiveSetlistBannerItem = { songId: string; title: string; key: string };

export type ActiveSetlistBannerProps = {
  name: string;
  items: ActiveSetlistBannerItem[];
  editHref?: string;
  liveHref?: string;
};

/** Tarjeta para retomar el ensayo o abrir el Modo Atril. Solo presentación: datos por props. */
export function ActiveSetlistBanner({
  name,
  items,
  editHref = "/setlists",
  liveHref = "/live",
}: ActiveSetlistBannerProps) {
  return (
    <section aria-label="Setlist activo">
      <div className="rounded-2xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent dark:from-amber-500/15 dark:via-slate-900 dark:to-slate-900 border border-amber-500/30 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-500/15 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              Setlist Activo
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white break-words">
              {name}{" "}
              <span className="font-normal text-slate-500 dark:text-slate-400 text-sm">
                ({songCountLabel(items.length)})
              </span>
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={editHref}
              className="px-3.5 py-2 rounded-xl text-sm font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Editar lista
            </Link>
            <Link
              href={liveHref}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-slate-900 shadow-sm shadow-amber-500/20 transition-colors"
            >
              Modo Atril
            </Link>
          </div>
        </div>

        {items.length > 0 && (
          <ol className="mt-4 pt-3.5 border-t border-amber-500/15 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {items.map((item, i) => (
              <li key={`${item.songId}-${i}`} className="shrink-0">
                <Link
                  href={songHref(item.songId)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-xs transition-colors"
                >
                  <span className="font-bold text-slate-500 dark:text-slate-400">{i + 1}.</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{item.title}</span>
                  {item.key && (
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400">{item.key}</span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
