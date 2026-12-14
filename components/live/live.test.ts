import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LiveLayout from "../../app/(live)/layout";
import { parseChordPro } from "@/lib/chordpro/parse";
import { LiveMinimalHeader } from "./LiveMinimalHeader";
import { LiveDrawer, LiveDrawerPanel } from "./LiveDrawer";
import { LiveSidebar } from "./LiveSidebar";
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
    expect(html).toContain(">G<"); // suena A (+2) con capo 2: se pisa G
  });
  it("el capo cambia los acordes que se muestran (postura = transposición − capo)", () => {
    const sinCapo = renderToStaticMarkup(createElement(LiveSongView, { ...base, semitones: 2 }));
    expect(sinCapo).toContain(">A<");
    const conCapo = renderToStaticMarkup(createElement(LiveSongView, { ...base, semitones: 2, capo: 2 }));
    expect(conCapo).toContain(">G<");
    expect(conCapo).not.toContain(">A<");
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

describe("LiveDrawer (SSR)", () => {
  const catalog = [
    { id: "a", title: "Aceite Fresco", artist: "New Wine", key: "C#m" },
    { id: "b", title: "A Ti Me Rindo", artist: "Hillsong", key: "Dm" },
    { id: "c", title: "Grande y Fuerte", artist: "Miel San Marcos", key: "G" },
  ];
  const items = [
    { songId: "a", title: "Aceite Fresco", artist: "New Wine", key: "D#m", current: true, spontaneous: false },
    { songId: "c", title: "Grande y Fuerte", artist: "Miel San Marcos", key: "G", current: false, spontaneous: true },
  ];
  const panel = (props: Partial<Parameters<typeof LiveDrawerPanel>[0]> = {}) =>
    renderToStaticMarkup(
      createElement(LiveDrawerPanel, {
        items, catalog, notation: "american", query: "", onQueryChange: () => {}, onJump: () => {}, onOpenSpontaneous: () => {}, ...props,
      }),
    );

  it("cerrado no renderiza nada", () => {
    expect(
      renderToStaticMarkup(
        createElement(LiveDrawer, { open: false, onClose: () => {}, setlistName: "Domingo", items, catalog, notation: "american", onJump: () => {}, onOpenSpontaneous: () => {} }),
      ),
    ).toBe("");
  });
  it("sin búsqueda lista el orden del servicio, marca la actual y las espontáneas", () => {
    const html = panel();
    expect(html).toContain("Orden en el servicio");
    expect(html).toMatch(/aria-current="true"[^>]*>[\s\S]*?Aceite Fresco/);
    expect(html.match(/aria-current/g)).toHaveLength(1);
    expect(html).toContain("Espontánea");
    expect(html).toContain("D#m");
    expect(html).not.toContain("Toca para agregar");
  });
  it("con búsqueda muestra los resultados del catálogo y marca los que ya están en el servicio", () => {
    const html = panel({ query: "a" });
    expect(html).toContain("Toca para agregar como espontánea y abrir");
    expect(html).toContain("A Ti Me Rindo");
    expect(html).toContain("Ya en el servicio"); // Aceite Fresco está en el servicio
    expect(html).not.toContain("Orden en el servicio");
  });
  it("sin coincidencias lo dice, y el tono respeta la notación latina", () => {
    expect(panel({ query: "zzzz" })).toContain("No hay canciones que coincidan con «zzzz»");
    expect(panel({ notation: "latin" })).toContain("Sol");
  });
  it("sin canciones en el servicio invita a buscar una", () => {
    expect(panel({ items: [] })).toContain("Todavía no hay canciones");
  });
});

describe("LiveSidebar (SSR)", () => {
  const items = [
    { songId: "a", title: "Aceite Fresco", artist: "New Wine", key: "D#m", current: true, spontaneous: false },
    { songId: "b", title: "Grande y Fuerte", artist: "Miel San Marcos", key: "G", current: false, spontaneous: true },
  ];
  const html = () =>
    renderToStaticMarkup(
      createElement(LiveSidebar, {
        setlistName: "Domingo AM", items, catalog: [], notation: "american", onJump: () => {}, onOpenSpontaneous: () => {}, onUnpin: () => {},
        className: "hidden md:block",
      }),
    );
  it("es un complemento accesible con el nombre del setlist y el botón para desanclar", () => {
    const out = html();
    expect(out).toContain('aria-label="Índice del servicio en vivo"');
    expect(out).toContain("Domingo AM");
    expect(out).toContain("Desanclar");
    expect(out).toContain("hidden md:block");
  });
  it("lista el orden del servicio con la actual marcada y las espontáneas", () => {
    const out = html();
    expect(out).toContain("Aceite Fresco");
    expect(out.match(/aria-current/g)).toHaveLength(1);
    expect(out).toContain("Espontánea");
    expect(out).toContain("max-h-[calc(100vh-18rem)]");
  });
});

describe("LiveMinimalHeader: mantener pantalla encendida", () => {
  const wake = (over: Partial<NonNullable<Parameters<typeof LiveMinimalHeader>[0]["wakeLock"]>> = {}) =>
    ({ pressed: true, active: true, failed: false, onToggle: () => {}, ...over });
  it("sin soporte no muestra el botón", () => {
    expect(render()).not.toContain("Mantener pantalla encendida");
  });
  it("muestra el botón con su estado (aria-pressed)", () => {
    expect(render({ wakeLock: wake() })).toMatch(/aria-pressed="true"[^>]*aria-label="Mantener pantalla encendida"|aria-label="Mantener pantalla encendida"[^>]*aria-pressed="true"/);
    expect(render({ wakeLock: wake({ pressed: false, active: false }) })).toContain('aria-pressed="false"');
  });
  it("activado pero sin bloqueo vigente (revocado por el navegador) lo distingue del activo", () => {
    const html = render({ wakeLock: wake({ active: false, failed: false }) });
    expect(html).toContain("Activado, pero el navegador no mantiene la pantalla encendida ahora mismo");
    expect(html).toContain("ring-amber-500/60");
    const ok = render({ wakeLock: wake() });
    expect(ok).not.toContain("Activado, pero");
    expect(ok).not.toContain("ring-amber-500/60");
  });
  it("si falló lo indica en el título", () => {
    expect(render({ wakeLock: wake({ active: false, failed: true }) })).toContain("No se pudo mantener la pantalla encendida");
  });
});
