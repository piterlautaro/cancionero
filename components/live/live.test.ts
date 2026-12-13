import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LiveLayout from "../../app/(live)/layout";
import { LiveMinimalHeader } from "./LiveMinimalHeader";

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

describe("LiveLayout (SSR)", () => {
  it("renderiza el encabezado mínimo y el contenido, sin navbar ni navegación móvil globales", () => {
    const html = renderToStaticMarkup(createElement(LiveLayout, null, createElement("p", null, "contenido")));
    expect(html).toContain("contenido");
    expect(html).toContain("Salir del Modo Atril");
    expect(html).not.toContain("Navegación principal");
    expect(html).not.toContain("Navegación móvil");
  });
});
