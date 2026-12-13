import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, generateStaticParams } from "../app/api/songs/[id]/route";
import { clearSongCache, fetchSong } from "./live-songs";

const song = { id: "x", title: "X", tags: [], sections: [] };
const res = (status: number, body: unknown = song) => new Response(JSON.stringify(body), { status });

beforeEach(clearSongCache);

describe("fetchSong", () => {
  it("pide /api/songs/<id> codificado y devuelve la canción", async () => {
    const señor = { ...song, id: "señor a" };
    const f = vi.fn().mockResolvedValue(res(200, señor));
    await expect(fetchSong("señor a", f)).resolves.toEqual(señor);
    expect(f).toHaveBeenCalledWith("/api/songs/se%C3%B1or%20a");
  });
  it("un id vacío o con Unicode mal formado no hace ninguna petición y es «no encontrada»", async () => {
    const f = vi.fn();
    await expect(fetchSong("", f)).resolves.toBeNull();
    await expect(fetchSong("\ud800", f)).resolves.toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
  it("rechaza una respuesta que no es la canción pedida (p. ej. el catálogo completo)", async () => {
    const f = vi.fn().mockImplementation(async () => res(200, [song]));
    await expect(fetchSong("x", f)).rejects.toThrow("Respuesta inválida");
    const g = vi.fn().mockImplementation(async () => res(200, { ...song, id: "otra" }));
    await expect(fetchSong("x", g)).rejects.toThrow("Respuesta inválida");
    await expect(fetchSong("x", g)).rejects.toThrow("Respuesta inválida");
    expect(g).toHaveBeenCalledTimes(2);
  });
  it("reutiliza la respuesta correcta", async () => {
    const f = vi.fn().mockImplementation(async () => res(200));
    await fetchSong("x", f);
    await fetchSong("x", f);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("404 es null y también se recuerda", async () => {
    const f = vi.fn().mockImplementation(async () => res(404, {}));
    await expect(fetchSong("x", f)).resolves.toBeNull();
    await fetchSong("x", f);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("un fallo no se cachea: reintentar vuelve a pedir", async () => {
    const f = vi.fn().mockResolvedValueOnce(res(500, {})).mockImplementation(async () => res(200));
    await expect(fetchSong("x", f)).rejects.toThrow("HTTP 500");
    await expect(fetchSong("x", f)).resolves.toEqual(song);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("un fallo de red tampoco se cachea", async () => {
    const f = vi.fn().mockRejectedValueOnce(new TypeError("offline")).mockImplementation(async () => res(200));
    await expect(fetchSong("x", f)).rejects.toThrow("offline");
    await expect(fetchSong("x", f)).resolves.toEqual(song);
  });
});

describe("GET /api/songs/[id]", () => {
  it("genera un parámetro por canción del catálogo", async () => {
    const params = await generateStaticParams();
    expect(params.length).toBeGreaterThan(50);
    expect(params[0]).toHaveProperty("id");
  });
  it("devuelve la canción y 404 si no existe o el id es inválido", async () => {
    const [{ id }] = await generateStaticParams();
    const ok = await GET(new Request("http://x"), { params: Promise.resolve({ id }) });
    expect(ok.status).toBe(200);
    expect((await ok.json()).id).toBe(id);
    for (const bad of ["no-existe-zzz", "%E0%A4%A", "../x"]) {
      const r = await GET(new Request("http://x"), { params: Promise.resolve({ id: bad }) });
      expect(r.status).toBe(404);
    }
  });
});
