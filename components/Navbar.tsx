"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MusicIcon, SettingsIcon } from "./icons";
import { isActive } from "./nav";
import { ThemeToggle } from "./ThemeToggle";
import { useActiveSetlistCount } from "@/lib/stores/setlists";

const linkBase = "px-3 py-1.5 rounded-lg text-sm transition-colors flex items-center gap-1.5";
const linkActive = "font-semibold bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white";
const linkIdle =
  "font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/70";

export function Navbar() {
  const pathname = usePathname();
  const setlistCount = useActiveSetlistCount();
  const cls = (href: string, extra = "") =>
    `${linkBase} ${isActive(pathname, href) ? linkActive : linkIdle} ${extra}`;
  const settingsActive = isActive(pathname, "/settings");

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link href="/" aria-label="Cancionero, inicio" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm shadow-amber-500/20 group-hover:bg-amber-600 transition-colors">
            <MusicIcon className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight hidden sm:inline">Cancionero</span>
        </Link>

        <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-2">
          <Link href="/" className={cls("/")}>
            Explorar
          </Link>
          <Link href="/setlists" className={cls("/setlists")}>
            <span>Setlists</span>
            <span className="px-1.5 py-0.5 text-xs font-bold rounded-full bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              {setlistCount}
            </span>
          </Link>
          <Link href="/live" className={cls("/live", "hidden md:flex")}>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" />
            <span>Modo Atril</span>
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href="/settings"
            title="Ajustes"
            aria-label="Ajustes"
            aria-current={settingsActive ? "page" : undefined}
            className={`p-2 rounded-lg transition-colors ${
              settingsActive
                ? "text-amber-500 bg-amber-500/10"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
            }`}
          >
            <SettingsIcon className="w-5 h-5" />
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
