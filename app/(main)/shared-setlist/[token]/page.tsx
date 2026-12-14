import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SharedSetlistView } from "@/components/setlists";
import { decodeRouteId } from "@/lib/route-id";
import { decodeSetlistToken } from "@/lib/setlist-share";
import { getSongs } from "@/lib/songs";

type Props = { params: Promise<{ token: string }> };

async function loadShared(params: Props["params"]) {
  const token = decodeRouteId((await params).token);
  return token === null ? null : decodeSetlistToken(token);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shared = await loadShared(params);
  return shared ? { title: `${shared.name} — Setlist compartido` } : {};
}

export default async function SharedSetlistPage({ params }: Props) {
  const shared = await loadShared(params);
  if (!shared) notFound();
  const songs = await getSongs();
  return (
    <SharedSetlistView
      shared={shared}
      songs={songs.map(({ id, title, artist, key, tempo, tags }) => ({ id, title, artist, key, tempo, tags }))}
    />
  );
}
