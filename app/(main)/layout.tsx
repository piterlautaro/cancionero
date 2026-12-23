import { Footer } from "@/components/Footer";
import { MobileNav } from "@/components/MobileNav";
import { Navbar } from "@/components/Navbar";
import { StorageWarning } from "@/components/StorageWarning";

/** Marco de la app normal: navbar global, contenedor central y navegación móvil. El Modo Atril vive en `(live)`. */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 pt-6">
        <StorageWarning className="mb-4" />
        {children}
      </main>
      <Footer />
      <MobileNav />
    </>
  );
}
