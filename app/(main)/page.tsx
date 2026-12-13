import { ActiveSetlistBannerContainer } from "@/components/setlists";
import { CatalogExplorer } from "@/components/catalog";
import { RecentSongsContainer } from "@/components/recents";
import { getSongs } from "@/lib/songs";

export default async function HomePage() {
  const songs = await getSongs();
  return (
    <div className="space-y-6">
      <h1 className="sr-only">Explorar</h1>
      <ActiveSetlistBannerContainer songs={songs.map(({ id, title }) => ({ id, title }))} />
      <RecentSongsContainer songs={songs} />
      <CatalogExplorer songs={songs} />
    </div>
  );
}
