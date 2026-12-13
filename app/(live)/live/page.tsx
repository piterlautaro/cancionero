import type { Metadata } from "next";
import { LiveStage } from "@/components/live";
import { getSongs } from "@/lib/songs";

export const metadata: Metadata = { title: "Modo Atril — Cancionero" };

export default async function LivePage() {
  const songs = await getSongs();
  // Solo los datos que necesita el cajón (el contenido de cada canción se pide aparte, de una en una).
  return <LiveStage songs={songs.map(({ id, title, artist, key }) => ({ id, title, artist, key }))} />;
}
