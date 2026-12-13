import { IconButton } from "@/components/ui";
import { cx } from "@/components/ui/cx";

export type FavoriteButtonProps = {
  /** Título de la canción: da el nombre accesible («Favorita: título»). */
  title: string;
  favorite: boolean;
  onToggle: () => void;
  className?: string;
};

const STAR =
  "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

/**
 * Botón de alternancia de la estrella de favorita. `aria-pressed` expresa el estado; el nombre accesible no cambia
 * al pulsar («Favorita: título»), como en cualquier botón de alternancia. Solo presentación.
 */
export function FavoriteButton({ title, favorite, onToggle, className }: FavoriteButtonProps) {
  return (
    <IconButton
      aria-label={`Favorita: ${title}`}
      title={favorite ? "Quitar de favoritas" : "Marcar como favorita"}
      aria-pressed={favorite}
      onClick={onToggle}
      className={cx("w-9 h-9 flex items-center justify-center shrink-0", className)}
    >
      {/* El color va en el icono: las clases de color de `IconButton` ganarían a las del botón. */}
      <svg
        className={cx("w-4 h-4", favorite ? "fill-current text-amber-700 dark:text-amber-400" : "fill-none")}
        stroke="currentColor"
        strokeWidth={1.6}
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        <path strokeLinejoin="round" d={STAR} />
      </svg>
    </IconButton>
  );
}
