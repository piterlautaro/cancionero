import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Setlist } from "@/lib/types";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ActiveSetlistBanner,
  AddSongModal,
  AddToSetlistBody,
  AddToSetlistModal,
  CreateSetlistModal,
  DeleteSetlistModal,
  SetlistHeaderCard,
  SetlistManager,
  SetlistSongList,
  SetlistSongRow,
  SetlistTabs,
  tabIdForKey,
} from "./index";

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

describe("ActiveSetlistBanner (SSR)", () => {
  const render = (items: { songId: string; title: string; key: string }[], name = "Servicio <b>") =>
    renderToString(createElement(ActiveSetlistBanner, { name, items }));

  it("muestra nombre escapado, conteo, enlaces y canciones numeradas", () => {
    const html = render([
      { songId: "a b", title: "Grande", key: "Am" },
      { songId: "n", title: "Nueva", key: "" },
    ]);
    expect(html).toContain("Servicio &lt;b&gt;");
    expect(html).toContain("2 canciones");
    expect(html).toContain('href="/setlists"');
    expect(html).toContain('href="/live"');
    expect(html).toContain('href="/song/a%20b"');
    expect(html).toContain("1.");
    expect(html).toContain("Am");
  });

  it("sin canciones omite la lista", () => {
    expect(render([])).not.toContain("<ol");
  });
});

describe("tabIdForKey", () => {
  const ids = ["a", "b", "c"];
  it("las flechas avanzan y retroceden con vuelta", () => {
    expect(tabIdForKey(ids, "a", "ArrowRight")).toBe("b");
    expect(tabIdForKey(ids, "c", "ArrowRight")).toBe("a");
    expect(tabIdForKey(ids, "a", "ArrowLeft")).toBe("c");
    expect(tabIdForKey(ids, "b", "ArrowLeft")).toBe("a");
  });
  it("Inicio y Fin saltan a los extremos", () => {
    expect(tabIdForKey(ids, "b", "Home")).toBe("a");
    expect(tabIdForKey(ids, "b", "End")).toBe("c");
  });
  it("ignora otras teclas, la lista vacía y las pestañas desconocidas", () => {
    expect(tabIdForKey(ids, "a", "Enter")).toBeNull();
    expect(tabIdForKey([], null, "ArrowRight")).toBeNull();
    expect(tabIdForKey(ids, "zzz", "ArrowRight")).toBe("a");
    expect(tabIdForKey(ids, null, "ArrowLeft")).toBe("c");
  });
});

describe("SetlistTabs (SSR)", () => {
  const items = lists.map((l) => ({ id: l.id, name: l.name, count: l.entries.length }));
  const render = (props: object = {}) =>
    renderToStaticMarkup(
      createElement(SetlistTabs, { items, selectedId: "b", activeId: "a", onSelect: () => {}, panelId: "p", ...props }),
    );

  it("es un tablist con la pestaña seleccionada, el conteo y la marca de activa", () => {
    const html = render();
    expect(html).toContain('role="tablist"');
    expect(html.match(/role="tab"/g)).toHaveLength(3);
    expect(html).toMatch(/id="setlist-tab-b"[^>]*aria-selected="true"[^>]*aria-controls="p"[^>]*tabindex="0"/);
    expect(html).toMatch(/id="setlist-tab-a"[^>]*aria-selected="false"[^>]*tabindex="-1"/);
    expect(html).toContain("Activa: ");
    expect(html).toContain("(5)");
    expect(html).toContain("Ensayo &lt;b&gt;");
  });

  it("sin selección válida la primera pestaña es la tabulable", () => {
    expect(render({ selectedId: null })).toMatch(/id="setlist-tab-a"[^>]*tabindex="0"/);
  });
});

describe("SetlistManager y CreateSetlistModal (SSR)", () => {
  it("sin setlists muestra el estado vacío y el botón de crear", () => {
    const html = renderToStaticMarkup(createElement(SetlistManager, { songs: [] }));
    expect(html).toContain("<h1");
    expect(html).toContain("Nueva lista");
    expect(html).toContain("Aún no tienes setlists");
    expect(html).not.toContain('role="tablist"');
  });

  it("el modal cerrado no renderiza nada", () => {
    expect(
      renderToStaticMarkup(createElement(CreateSetlistModal, { open: false, onClose: () => {}, onCreate: () => {} })),
    ).toBe("");
  });
});

describe("AddSongModal (SSR)", () => {
  it("cerrado no renderiza nada", () => {
    expect(
      renderToStaticMarkup(
        createElement(AddSongModal, {
          open: false,
          onClose: () => {},
          setlistName: "x",
          songs: [],
          inListIds: new Set<string>(),
          notation: "american",
          onAdd: () => {},
        }),
      ),
    ).toBe("");
  });
});

describe("SetlistHeaderCard (SSR)", () => {
  const render = (props: object = {}) =>
    renderToStaticMarkup(
      createElement(SetlistHeaderCard, {
        name: "Servicio <AM>",
        songCount: 5,
        active: false,
        onActivate: () => {},
        onDelete: () => {},
        onShare: () => {},
        ...props,
      }),
    );

  it("inactiva: ofrece «Usar como activa» y no muestra la marca de activa", () => {
    const html = render();
    expect(html).toContain("<h2");
    expect(html).toContain("Servicio &lt;AM&gt;");
    expect(html).toContain("5 canciones");
    expect(html).toContain("Usar como activa");
    expect(html).not.toContain("Lista activa en Atril");
  });

  it("activa: muestra la marca y oculta «Usar como activa»", () => {
    const html = render({ active: true });
    expect(html).toContain("Lista activa en Atril");
    expect(html).not.toContain("Usar como activa");
  });

  it("el botón de eliminar es accesible y el Modo Atril enlaza a /live", () => {
    const html = render();
    expect(html).toContain('aria-label="Eliminar setlist: Servicio &lt;AM&gt;"');
    expect(html).toContain('href="/live"');
    expect(html).toContain("Abrir Modo Atril");
  });

  it("singular de una canción", () => {
    expect(render({ songCount: 1 })).toContain("1 canción");
  });
});

describe("DeleteSetlistModal (SSR)", () => {
  it("cerrado no renderiza nada", () => {
    expect(
      renderToStaticMarkup(
        createElement(DeleteSetlistModal, { open: false, onClose: () => {}, onConfirm: () => {}, name: "x", songCount: 0 }),
      ),
    ).toBe("");
  });
});

describe("SetlistSongRow y SetlistSongList (SSR)", () => {
  const song = { id: "s1", title: "Sublime <gracia>", artist: "Ana", key: "Dm", tempo: 72 };
  const row = (props: object = {}) =>
    renderToStaticMarkup(
      createElement(SetlistSongRow, {
        position: 2,
        total: 3,
        songId: "s1",
        song,
        entryKey: "Dm",
        capo: 0,
        notation: "american",
        accidentals: "sharp",
        onMove: () => {},
        onKeyChange: () => {},
        onRemove: () => {},
        ...props,
      }),
    );

  it("muestra título, artista, BPM, enlace y controles accesibles", () => {
    const html = row();
    expect(html).toContain("Sublime &lt;gracia&gt;");
    expect(html).toContain("Ana · 72 BPM");
    expect(html).toContain('href="/song/s1"');
    expect(html).toContain('aria-label="Subir «Sublime &lt;gracia&gt;» una posición"');
    expect(html).toContain('aria-label="Quitar «Sublime &lt;gracia&gt;» de esta lista"');
    expect(html).toContain('aria-label="Tonalidad para Sublime &lt;gracia&gt;"');
    expect(html).not.toContain("Orig:");
  });

  it("el selector tiene las 12 raíces con la calidad original y marca la guardada", () => {
    const html = row({ entryKey: "Em" });
    expect(html.match(/<option/g)).toHaveLength(12);
    expect(html).toContain('<option value="Em" selected="">Em</option>');
    expect(html).toContain('value="C#m"');
    expect(html).toContain("(Orig: Dm)");
  });

  it("respeta notación latina y alteraciones en el selector", () => {
    const html = row({ entryKey: "Dm", notation: "latin", accidentals: "flat" });
    expect(html).not.toContain("(Orig:");
    expect(html).toContain('<option value="Dm" selected="">Rem</option>');
    expect(html).toContain('value="Ebm"');
  });

  it("deshabilita subir en la primera posición y bajar en la última", () => {
    expect(row({ position: 1 })).toMatch(/data-action="up"[^>]*disabled/);
    expect(row({ position: 3 })).toMatch(/data-action="down"[^>]*disabled/);
    expect(row()).not.toMatch(/data-action="up"[^>]*disabled/);
  });

  it("canción que ya no existe: avisa y deja quitarla", () => {
    const html = row({ song: null, songId: "borrada" });
    expect(html).toContain("borrada");
    expect(html).toContain("Esta canción ya no está en el repertorio");
    expect(html).toContain('data-action="remove"');
    expect(html).not.toContain("<a ");
  });

  it("muestra el capo guardado en la entrada", () => {
    expect(row({ capo: 3 })).toContain("Capo 3");
  });

  const list = (entries: Setlist["entries"]) =>
    renderToStaticMarkup(
      createElement(SetlistSongList, {
        entries,
        songs: new Map([[song.id, song]]),
        notation: "american",
        accidentals: "sharp",
        onMove: () => {},
        onKeyChange: () => {},
        onRemove: () => {},
        onAddSong: () => {},
        addButtonId: "add-btn",
      }),
    );

  it("lista vacía: estado vacío con botón para agregar canciones", () => {
    const html = list([]);
    expect(html).toContain("Esta lista aún no tiene canciones");
    expect(html).toMatch(/<button[^>]*data-empty-cta[^>]*>\+ Agregar canciones/);
    expect(html).not.toContain("<ol");
  });

  it("siempre ofrece «Agregar canción del catálogo» en la cabecera de la lista", () => {
    expect(list([])).toContain('id="add-btn"');
    const withSongs = list([{ songId: "s1", key: "Dm", capo: 0 }]);
    expect(withSongs).toContain('id="add-btn"');
    expect(withSongs).toContain("Agregar canción del catálogo");
    expect(withSongs).not.toContain("data-empty-cta");
  });

  it("lista con canciones: una fila por entrada, en orden, numerada", () => {
    const html = list([
      { songId: "s1", key: "Dm", capo: 0 },
      { songId: "x", key: "G", capo: 0 },
    ]);
    expect(html).toContain("<ol");
    expect(html.match(/data-song-id=/g)).toHaveLength(2);
    expect(html.indexOf("Sublime")).toBeLessThan(html.indexOf('data-song-id="x"'));
  });
});
