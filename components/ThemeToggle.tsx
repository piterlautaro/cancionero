"use client";

import { THEME_KEY } from "@/lib/keys";
import { writeJSON } from "@/lib/storage";
import { MoonIcon, SunIcon } from "./icons";

export function ThemeToggle() {
  const toggle = () => {
    const isDark = document.documentElement.classList.toggle("dark");
    writeJSON(THEME_KEY, isDark ? "dark" : "light");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title="Cambiar tema claro/oscuro"
      aria-label="Cambiar tema claro/oscuro"
      className="cursor-pointer p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
    >
      <SunIcon className="w-5 h-5 hidden dark:block text-amber-400" />
      <MoonIcon className="w-5 h-5 block dark:hidden" />
    </button>
  );
}
