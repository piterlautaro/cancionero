"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookIcon, ListIcon, SearchIcon, SettingsIcon } from "./icons";
import { isActive } from "./nav";

const items = [
  { href: "/", label: "Explorar", Icon: SearchIcon },
  { href: "/setlists", label: "Setlists", Icon: ListIcon },
  { href: "/live", label: "Modo Atril", Icon: BookIcon },
  { href: "/settings", label: "Ajustes", Icon: SettingsIcon },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación móvil"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-around"
    >
      {items.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1 text-xs ${
              active
                ? "text-amber-600 dark:text-amber-400 font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
