import { PagePlaceholder } from "@/components/PagePlaceholder";

export default async function SongPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PagePlaceholder title={`Canción ${id}`} source="legacy/song.html" />;
}
