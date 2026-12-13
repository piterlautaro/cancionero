import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SongOpenTracker, SongView } from "@/components/song";
import { decodeRouteId } from "@/lib/route-id";
import { getSong } from "@/lib/songs";

type Props = { params: Promise<{ id: string }> };

async function loadSong(params: Props["params"]) {
  const id = decodeRouteId((await params).id);
  return id === null ? null : getSong(id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const song = await loadSong(params);
  return song ? { title: `${song.title} — Cancionero` } : {};
}

export default async function SongPage({ params }: Props) {
  const song = await loadSong(params);
  if (!song) notFound();

  return (
    <>
      <SongOpenTracker songId={song.id} songKey={song.key ?? ""} />
      <SongView song={song} />
    </>
  );
}
