import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LiveLayout from "../../app/(live)/layout";
import { parseChordPro } from "@/lib/chordpro/parse";
import { LiveMinimalHeader } from "./LiveMinimalHeader";
import { LiveStage } from "./LiveStage";
import { LiveMessage, LiveSongView } from "./LiveSongView";

const render = (props: Parameters<typeof LiveMinimalHeader>[0] = {}) =>
  renderToStaticMarkup(createElement(LiveMinimalHeader, props));

describe("LiveMinimalHeader (SSR)", () => {
  it("sin datos muestra el estado vacío con anterior/siguiente deshabilitados", () => {
    const html = render();
    expect(html).toContain("Modo Atril");
    expect(html).toContain("Sin canción");
    expect(html).toMatch(/aria-label="Canción anterior"[^>]*disabled/);
    expect(html).toMatch(/aria-label="Siguiente canción"[^>]*disabled/);
  });

  it("muestra progreso y título, y el enlace de salida apunta a /setlists por defecto", () => {
    const html = render({ progressLabel: "1 de 5 · Domingo AM", title: "Grande y Fuerte", canNext: true, onNext: () => {} });
    expect(html).toContain("1 de 5 · Domingo AM");
    expect(html).toContain("Grande y Fuerte");
    expect(html).toContain('href="/setlists"');
    expect(html).not.toMatch(/aria-label="Siguiente canción"[^>]*disabled/);
  });

  it("incluye el cambio de tema", () => {
    expect(render()).toContain('aria-label="Cambiar tema claro/oscuro"');
  });
});

describe("LiveStage (SSR)", () => {
  it("antes de hidratar muestra «Cargando…» (no «sin setlist») y el encabezado mínimo", () => {
    const html = renderToStaticMarkup(createElement(LiveStage));
    expect(html).toContain("Cargando…");
    expect(html).not.toContain("No hay un setlist activo");
    expect(html).toContain("Salir del Modo Atril");
  });
});

describe("LiveLayout (SSR)", () => {
  it("no agrega navbar ni navegación móvil globales", () => {
    const html = renderToStaticMarkup(createElement(LiveLayout, null, createElement("p", null, "contenido")));
    expect(html).toBe("<p>contenido</p>");
  });
});

describe("LiveMessage (SSR)", () => {
  it("muestra título, detalle y enlace", () => {
    const html = renderToStaticMarkup(
      createElement(LiveMessage, { title: "No hay un setlist activo", href: "/setlists", linkLabel: "Ir a Setlists" }, "detalle"),
    );
    expect(html).toContain("No hay un setlist activo");
    expect(html).toContain("detalle");
    expect(html).toContain('href="/setlists"');
  });
});

const song = parseChordPro("{title: Grande}\n{artist: Ana}\n{key: G}\n{tempo: 80}\n[G]Grande es [C]Dios", "grande");

describe("LiveSongView (SSR)", () => {
  const base = { song, semitones: 0, notation: "american" as const, accidentals: "sharp" as const, showChords: true, fontSizePx: 16 };
  it("muestra título, datos y los acordes de la hoja", () => {
    const html = renderToStaticMarkup(createElement(LiveSongView, { ...base, keyLabel: "A", capo: 2, semitones: 2 }));
    expect(html).toContain("Grande");
    expect(html).toContain("Ana · Tono A · Capo 2 · 80 BPM");
    expect(html).toContain('data-chord="G"');
    expect(html).toContain(">A<"); // G transpuesto +2
  });
  it("sin tono ni capo omite esos datos y respeta la notación latina", () => {
    const html = renderToStaticMarkup(createElement(LiveSongView, { ...base, keyLabel: "G", notation: "latin" }));
    expect(html).toContain("Tono Sol");
    expect(html).not.toContain("Capo");
  });
  it("en vista compacta muestra el mapa de acordes en lugar de la hoja", () => {
    const full = renderToStaticMarkup(createElement(LiveSongView, base));
    const compact = renderToStaticMarkup(createElement(LiveSongView, { ...base, view: "compact" }));
    expect(compact).toContain("leading-loose"); // línea de acordes del mapa compacto
    expect(full).not.toContain("leading-loose");
    expect(compact).toContain('data-chord="G"');
  });
  it("oculta los acordes si showChords es false", () => {
    expect(renderToStaticMarkup(createElement(LiveSongView, { ...base, showChords: false }))).not.toContain("data-chord");
  });
});
