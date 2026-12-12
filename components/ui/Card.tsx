import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        "rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4",
        className,
      )}
      {...rest}
    />
  );
}
