import { SetlistManager } from "@/components/setlists";
import { getSongs } from "@/lib/songs";

export default async function SetlistsPage() {
  const songs = await getSongs();
  return <SetlistManager songs={songs.map(({ id, title, artist, key, tempo, tags }) => ({ id, title, artist, key, tempo, tags }))} />;
}
