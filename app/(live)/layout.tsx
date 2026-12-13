import { LiveMinimalHeader } from "@/components/live";

/** Modo Atril: sin navbar ni navegación móvil globales, solo el encabezado mínimo. */
export default function LiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LiveMinimalHeader />
      <main className="max-w-3xl mx-auto px-4 pt-5 pb-36">{children}</main>
    </>
  );
}
