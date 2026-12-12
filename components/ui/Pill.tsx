import type { ButtonHTMLAttributes } from "react";
import { cx } from "./cx";

export type PillProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed"> & {
  active?: boolean;
  /** Tipografía monoespaciada y más compacta (píldoras de tono). */
  mono?: boolean;
};

export function Pill({
  active = false,
  mono = false,
  type = "button",
  className,
  ...rest
}: PillProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cx(
        "shrink-0 inline-flex items-center gap-1.5 rounded-full transition-all cursor-pointer",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500",
        mono ? "px-3 py-1.5 text-xs font-mono font-semibold" : "px-3.5 py-1.5 text-sm",
        active
          ? "font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
          : "font-medium bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
        className,
      )}
      {...rest}
    />
  );
}
