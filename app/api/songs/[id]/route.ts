import { decodeRouteId } from "@/lib/route-id";
import { getSong, getSongs } from "@/lib/songs";

// Una canción por archivo estático (se genera en el build): el Modo Atril descarga solo la actual y las
// vecinas del setlist, no el catálogo completo. Un id desconocido responde 404.
export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getSongs()).map((song) => ({ id: song.id }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = decodeRouteId((await params).id);
  const song = id === null ? null : await getSong(id);
  return song ? Response.json(song) : Response.json({ error: "not found" }, { status: 404 });
}
