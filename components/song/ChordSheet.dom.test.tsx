// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { parseChordPro } from "@/lib/chordpro/parse";
import { ChordSheet } from "./ChordSheet";

// Ejemplo de prueba de componente (X3): interacción real en jsdom con Testing Library.
// Cada ítem de UI nuevo trae una prueba así junto a su componente (`*.test.tsx`).
const song = parseChordPro("{title: T}\n{comment: Verso 1}\n[C]Hola [G/B]mundo\n", "t");

describe("ChordSheet (DOM)", () => {
  it("al pulsar un acorde entrega el acorde tal como está en la canción", async () => {
    const onChordClick = vi.fn();
    render(<ChordSheet song={song} onChordClick={onChordClick} />);

    await userEvent.click(screen.getByRole("button", { name: "G/B" }));

    expect(onChordClick).toHaveBeenCalledExactlyOnceWith("G/B");
  });

  it("muestra el acorde transpuesto pero entrega el original", async () => {
    const onChordClick = vi.fn();
    render(<ChordSheet song={song} semitones={2} onChordClick={onChordClick} />);

    await userEvent.click(screen.getByRole("button", { name: "D" }));

    expect(onChordClick).toHaveBeenCalledExactlyOnceWith("C");
  });

  it("con capo muestra la postura que se pisa pero entrega el original", async () => {
    const onChordClick = vi.fn();
    // Capo 2 sin transponer: se pisa 2 semitonos por debajo (C → A#, G/B → F/A), como en el popover y el PDF.
    render(<ChordSheet song={song} capo={2} onChordClick={onChordClick} />);

    expect(screen.getByRole("button", { name: "F/A" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "A#" }));

    expect(onChordClick).toHaveBeenCalledExactlyOnceWith("C");
  });

  it("en una línea de solo acordes ninguno lleva fila de letra (todos quedan alineados)", () => {
    const intro = parseChordPro("{title: T}\n{comment: Intro}\n[F] [C] [Gm] [Dm]\n", "t");
    render(<ChordSheet song={intro} />);

    expect(screen.getAllByRole("button")).toHaveLength(4);
    // Cada acorde vive en una columna con una sola fila: la de la letra no existe.
    for (const button of screen.getAllByRole("button")) {
      expect(button.parentElement?.parentElement?.children).toHaveLength(1);
    }
  });

  it("se puede activar con el teclado", async () => {
    const onChordClick = vi.fn();
    render(<ChordSheet song={song} onChordClick={onChordClick} />);

    await userEvent.tab();
    expect(screen.getByRole("button", { name: "C" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");

    expect(onChordClick).toHaveBeenCalledExactlyOnceWith("C");
  });

  it("sin acordes visibles no hay botones", () => {
    render(<ChordSheet song={song} showChords={false} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByText("Hola mundo")).toBeInTheDocument();
  });
});
