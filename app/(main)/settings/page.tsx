import { getSongs } from "@/lib/songs";
import { BackupManager } from "@/components/settings/BackupManager";
import { CommunityRequest } from "@/components/settings/CommunityRequest";
import { InstallApp } from "@/components/settings/InstallApp";
import { OfflineManager } from "@/components/settings/OfflineManager";
import { PdfExporter } from "@/components/settings/PdfExporter";
import { ReadingPreferences } from "@/components/settings/ReadingPreferences";

export default async function SettingsPage() {
  // Al cliente solo viaja el número de canciones: el catálogo completo (letras y acordes) lo descarga
  // el exportador desde /api/songs al pulsar «Descargar PDF». /settings se prerenderiza en el build:
  // si el catálogo no se puede leer, el build debe fallar en lugar de dejar fijada una exportación desactivada.
  const songCount = (await getSongs()).length;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Ajustes y Herramientas</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Configura tu experiencia de lectura
        </p>
      </div>
      <PdfExporter songCount={songCount} />
      <ReadingPreferences />
      <InstallApp />
      <OfflineManager />
      <BackupManager />
      <CommunityRequest />
    </div>
  );
}
