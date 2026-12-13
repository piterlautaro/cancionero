import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SongHeaderBar, SongOpenTracker } from "@/components/song";
import { getSong } from "@/lib/songs";

type Props = { params: Promise<{ id: string }> };

/** El segmento puede llegar codificado (`se%C3%B1or`); un `%` mal formado equivale a un id inexistente. */
function decodeId(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

async function loadSong(params: Props["params"]) {
  const id = decodeId((await params).id);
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
      <SongHeaderBar song={song} />
      {/* P-C2: aquí va ChordSheet con la canción ya parseada. */}
    </>
  );
}
