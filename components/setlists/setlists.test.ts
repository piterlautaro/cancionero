import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Setlist } from "@/lib/types";
import { AddToSetlistBody, AddToSetlistModal } from "./index";

const sl = (id: string, name: string, n: number): Setlist => ({
  id,
  name,
  entries: Array.from({ length: n }, (_, i) => ({ songId: `s${i}`, key: "C", capo: 0 })),
});
const lists = [sl("a", "Servicio Domingo", 5), sl("b", "Ensayo <b>", 1), sl("c", "Vigilia", 0)];

describe("AddToSetlistBody (SSR)", () => {
  const render = (props: object = {}) =>
    renderToString(
      createElement(AddToSetlistBody, {
        setlists: lists,
        checkedIds: ["a"],
        activeId: "a",
        onToggle: () => {},
        ...props,
      }),
    );

  it("marca solo los setlists que contienen la canción", () => {
    const html = render();
    expect(html.match(/type="checkbox"/g)).toHaveLength(3);
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toContain("5 canciones · Activo");
    expect(html).toContain("1 canción");
  });
  it("escapa los nombres", () => {
    expect(render()).not.toContain("<b>");
    expect(render()).toContain("Ensayo &lt;b&gt;");
  });
  it("sin setlists muestra un mensaje; el campo de alta solo si hay onCreate", () => {
    const empty = render({ setlists: [], checkedIds: [] });
    expect(empty).toContain("Aún no tienes setlists.");
    expect(empty).not.toContain('type="text"');
    expect(render({ onCreate: () => {} })).toContain('type="text"');
  });
});

describe("AddToSetlistModal (SSR)", () => {
  it("cerrado no renderiza nada", () => {
    const html = renderToString(
      createElement(AddToSetlistModal, {
        open: false,
        onClose: () => {},
        songTitle: "Canción",
        setlists: lists,
        checkedIds: [],
        onToggle: () => {},
      }),
    );
    expect(html).toBe("");
  });
});
