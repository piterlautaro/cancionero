import { getSongs } from "@/lib/songs";
import { BackupManager } from "@/components/settings/BackupManager";
import { CommunityRequest } from "@/components/settings/CommunityRequest";
import { OfflineManager } from "@/components/settings/OfflineManager";
import { PdfExporter } from "@/components/settings/PdfExporter";
import { ReadingPreferences } from "@/components/settings/ReadingPreferences";

export default async function SettingsPage() {
  // Un fallo al leer el catálogo solo afecta al exportador: respaldo, offline y preferencias siguen disponibles.
  const songs = await getSongs().catch(() => null);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Ajustes y Herramientas</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Configura tu experiencia de lectura
        </p>
      </div>
      <PdfExporter songs={songs} />
      <ReadingPreferences />
      <OfflineManager />
      <BackupManager />
      <CommunityRequest />
    </div>
  );
}
