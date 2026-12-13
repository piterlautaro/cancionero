import { getSongs } from "@/lib/songs";

// Catálogo completo para el exportador de PDF de /settings: se genera una sola vez en el build y el
// cliente lo descarga solo al pulsar «Descargar PDF», no con cada visita a la página de ajustes.
// Si el catálogo no se puede leer, el build falla en lugar de dejar una respuesta vacía fijada.
export const dynamic = "force-static";

export async function GET() {
  return Response.json(await getSongs());
}
