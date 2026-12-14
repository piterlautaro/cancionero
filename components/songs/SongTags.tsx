import { tagLabel } from "@/lib/catalog";
import { cx } from "@/components/ui/cx";

/** Tags de solo lectura (no son botones, por eso no usan `Pill`). */
export function SongTags({
  tags,
  max = 3,
  className,
}: {
  tags: readonly string[];
  max?: number;
  className?: string;
}) {
  const shown = max > 0 ? tags.slice(0, max) : [];
  if (shown.length === 0) return null;
  const hidden = tags.length - shown.length;
  return (
    <ul className={cx("flex flex-wrap gap-1", className)} aria-label="Tags">
      {shown.map((tag) => (
        <li
          key={tag}
          className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        >
          {tagLabel(tag)}
        </li>
      ))}
      {hidden > 0 ? (
        <li className="px-2 py-0.5 rounded-full text-[11px] font-medium text-slate-500 dark:text-slate-400">
          +{hidden}
        </li>
      ) : null}
    </ul>
  );
}
