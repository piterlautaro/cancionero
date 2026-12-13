import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SongHeaderBar } from "./index";

describe("SongHeaderBar", () => {
  it("muestra título, metadatos y enlace de volver", () => {
    const html = renderToStaticMarkup(
      createElement(SongHeaderBar, { song: { title: "Señor <Bueno>", artist: "Ana", key: "G", tempo: 72 } }),
    );
    expect(html).toContain("Señor &lt;Bueno&gt;");
    expect(html).toContain("Ana · Tono G · 72 BPM");
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-label="Volver al cancionero"');
  });

  it("omite los metadatos ausentes y renderiza acciones", () => {
    const html = renderToStaticMarkup(
      createElement(SongHeaderBar, {
        song: { title: "Solo título" },
        backHref: "/setlists",
        actions: createElement("button", null, "X"),
      }),
    );
    expect(html).not.toContain("<p ");
    expect(html).toContain('href="/setlists"');
    expect(html).toContain("<button>X</button>");
  });
});
