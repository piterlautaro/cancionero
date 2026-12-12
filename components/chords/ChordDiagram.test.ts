import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getChordShape } from "@/lib/chords/shapes";
import { ChordDiagram } from "./ChordDiagram";

const render = (name: string, chord = name) =>
  renderToStaticMarkup(createElement(ChordDiagram, { name, shape: getChordShape(chord) }));

describe("ChordDiagram", () => {
  it("es un SVG accesible con el nombre del acorde", () => {
    const html = render("Am");
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Diagrama del acorde Am');
    expect(html).toContain("<title>Diagrama del acorde Am");
    expect(html).toContain('viewBox="0 0 175 185"');
  });

  it("dibuja 6 cuerdas, 4 trastes, cejuela gruesa y marcadores en un acorde abierto", () => {
    const html = render("C");
    expect((html.match(/stroke-opacity="0.5"/g) ?? []).length).toBe(6);
    expect((html.match(/stroke-opacity="0.3"/g) ?? []).length).toBe(4);
    expect(html).toContain('stroke-width="4.5"');
    expect(html).toContain("×"); // 6.ª muteada
    expect(html).not.toContain("fr</text>");
    expect((html.match(/fill-amber-500/g) ?? []).length).toBe(3); // C: 3 puntos
  });

  it("muestra el traste inicial y sin cejuela gruesa cuando baseFret > 1", () => {
    const html = render("F#");
    expect(html).toContain("2fr");
    expect(html).not.toContain('stroke-width="4.5"');
  });

  it("acepta className", () => {
    const html = renderToStaticMarkup(
      createElement(ChordDiagram, { name: "G", shape: getChordShape("G"), className: "w-40" }),
    );
    expect(html).toContain("w-40");
  });
});
