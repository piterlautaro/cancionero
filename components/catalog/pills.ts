import type { CatalogPill } from "@/lib/catalog";

export type PillOption = { value: CatalogPill; label: string; mono?: boolean };

/** Píldoras de categoría (como `legacy/index.html`). */
export const CATEGORY_PILLS: readonly PillOption[] = [
  { value: "all", label: "Todas" },
  { value: "favoritas", label: "Favoritas" },
  { value: "adoracion", label: "Adoración / Lentas" },
  { value: "jubilo", label: "Júbilo / Rápidas" },
];

/** Píldoras de tono. */
export const KEY_PILLS: readonly PillOption[] = ["C", "D", "G", "Em"].map((k) => ({
  value: `key:${k}` as const,
  label: `Tono ${k}`,
  mono: true,
}));

/** `true` si hay texto o una píldora distinta de «Todas»: el catálogo está filtrado. */
export function isFiltered(query: string, pill: CatalogPill): boolean {
  return query.trim() !== "" || pill !== "all";
}
