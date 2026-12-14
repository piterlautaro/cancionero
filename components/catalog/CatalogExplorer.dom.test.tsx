// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { parseChordPro } from "@/lib/chordpro/parse";
import { FAVORITES_KEY, SONG_SETTINGS_KEY } from "@/lib/keys";
import { favoritesStore } from "@/lib/stores/favorites";
import { songSettingsStore } from "@/lib/stores/song-settings";
import { CatalogExplorer } from "./CatalogExplorer";

// Aunque este `.cho` traiga el tag `favorita`, no cuenta: las favoritas son solo las que marca el usuario.
const songs = [
  parseChordPro("{title: Aleluya}\n{key: G}\n{tag: favorita}\nGloria", "aleluya"),
  parseChordPro("{title: Cuan Grande}\n{key: C}\nCielos", "cuan-grande"),
  parseChordPro("{title: Ángel}\n{key: Em}\nPaz", "angel"),
];

const stored = () => JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "null");
const star = (title: string) => screen.getByRole("button", { name: `Favorita: ${title}` });

beforeEach(() => {
  localStorage.clear();
  songSettingsStore.set({});
  favoritesStore.set([]); // el store es de módulo: se parte de cero en cada prueba
  localStorage.clear();
});

describe("CatalogExplorer: favoritas", () => {
  it("empieza sin favoritas, aunque el `.cho` traiga el tag", () => {
    render(<CatalogExplorer songs={songs} />);
    for (const s of songs) expect(star(s.title)).toHaveAttribute("aria-pressed", "false");
  });

  it("marcar una canción la guarda y la muestra en la píldora «Favoritas»", async () => {
    render(<CatalogExplorer songs={songs} />);
    await userEvent.click(star("Cuan Grande"));

    expect(star("Cuan Grande")).toHaveAttribute("aria-pressed", "true");
    expect(stored()).toEqual(["cuan-grande"]);

    await userEvent.click(screen.getByRole("button", { name: "Favoritas" }));
    expect(screen.getByRole("link", { name: /Cuan Grande/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Aleluya/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Ángel/ })).not.toBeInTheDocument();
  });

  it("desmarcar la última favorita explica el estado vacío", async () => {
    render(<CatalogExplorer songs={songs} />);
    await userEvent.click(star("Ángel"));
    await userEvent.click(screen.getByRole("button", { name: "Favoritas" }));
    await userEvent.click(star("Ángel"));

    expect(stored()).toEqual([]);
    expect(screen.getByText("Aún no tienes favoritas")).toBeInTheDocument();
  });

  it("«Favoritas» sin ninguna marcada no usa el mensaje de búsqueda sin resultados", async () => {
    render(<CatalogExplorer songs={songs} />);
    await userEvent.click(screen.getByRole("button", { name: "Favoritas" }));
    expect(screen.getByText("Aún no tienes favoritas")).toBeInTheDocument();
    expect(screen.queryByText("No encontramos canciones")).not.toBeInTheDocument();
  });

  it("buscar dentro de las favoritas sin resultados usa el mensaje de siempre", async () => {
    render(<CatalogExplorer songs={songs} />);
    await userEvent.click(star("Ángel"));
    await userEvent.click(screen.getByRole("button", { name: "Favoritas" }));
    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar canción" }), "zzz");
    expect(screen.getByText("No encontramos canciones")).toBeInTheDocument();
  });

  it("las favoritas guardadas en otra sesión se ven al montar", () => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(["angel", 7, "angel", ""]));
    favoritesStore.subscribe(() => {})(); // fuerza la relectura del storage
    render(<CatalogExplorer songs={songs} />);
    expect(star("Ángel")).toHaveAttribute("aria-pressed", "true");
    expect(star("Aleluya")).toHaveAttribute("aria-pressed", "false");
  });
});

describe("CatalogExplorer: tono y capo guardados", () => {
  it("muestra el tono transpuesto y el capo guardados en localStorage", () => {
    localStorage.setItem(SONG_SETTINGS_KEY, JSON.stringify({ aleluya: { semitones: 2, capo: 2 } }));
    songSettingsStore.subscribe(() => {})(); // fuerza la relectura del storage
    render(<CatalogExplorer songs={songs} />);

    expect(screen.getByTitle("Tono A")).toBeInTheDocument(); // G +2
    expect(screen.getByTitle("Capo en el traste 2")).toBeInTheDocument();
    expect(screen.getByTitle("Tono C")).toBeInTheDocument(); // Cuan Grande, sin cambios
  });

  it("la píldora y la búsqueda por tono usan el tono transpuesto", async () => {
    localStorage.setItem(SONG_SETTINGS_KEY, JSON.stringify({ aleluya: { semitones: 5, capo: 0 } })); // G → C
    songSettingsStore.subscribe(() => {})();
    render(<CatalogExplorer songs={songs} />);

    await userEvent.click(screen.getByRole("button", { name: "Tono C" }));
    expect(screen.getByRole("link", { name: /Aleluya/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Cuan Grande/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Tono G" }));
    expect(screen.queryByRole("link", { name: /Aleluya/ })).not.toBeInTheDocument();
  });

  it("reacciona al cambiar el tono desde otra parte de la app", async () => {
    render(<CatalogExplorer songs={songs} />);
    await userEvent.click(screen.getByRole("button", { name: "Tono D" }));
    expect(screen.queryByRole("link", { name: /Aleluya/ })).not.toBeInTheDocument();

    act(() => songSettingsStore.set({ aleluya: { semitones: 2, capo: 0 } })); // G → A, no D
    expect(screen.queryByRole("link", { name: /Aleluya/ })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar canción" }), "A");
    await userEvent.click(screen.getByRole("button", { name: "Todas" }));
    expect(screen.getByRole("link", { name: /Aleluya/ })).toBeInTheDocument();
  });
});
