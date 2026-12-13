import { MobileNav } from "@/components/MobileNav";
import { Navbar } from "@/components/Navbar";

/** Marco de la app normal: navbar global, contenedor central y navegación móvil. El Modo Atril vive en `(live)`. */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 pt-6 pb-24">{children}</main>
      <MobileNav />
    </>
  );
}
