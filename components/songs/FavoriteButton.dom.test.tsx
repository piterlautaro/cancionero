// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Song } from "@/lib/types";
import { FavoriteButton } from "./FavoriteButton";
import { SongRow } from "./SongRow";

const song: Song = { id: "s1", title: "Cuán Grande", artist: "Himno", key: "C", tags: [], sections: [] };

describe("FavoriteButton", () => {
  it("es un botón de alternancia con el título en su nombre accesible", async () => {
    const onToggle = vi.fn();
    const { rerender } = render(<FavoriteButton title="Cuán Grande" favorite={false} onToggle={onToggle} />);
    const button = screen.getByRole("button", { name: "Favorita: Cuán Grande" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAttribute("title", "Marcar como favorita");

    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(<FavoriteButton title="Cuán Grande" favorite onToggle={onToggle} />);
    // El nombre no cambia al pulsar: solo el estado.
    expect(screen.getByRole("button", { name: "Favorita: Cuán Grande" })).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAttribute("title", "Quitar de favoritas");
  });

  it("la estrella marcada va rellena y en ámbar (el color va en el icono, no en el botón)", () => {
    const { rerender } = render(<FavoriteButton title="X" favorite={false} onToggle={() => {}} />);
    const icon = () => screen.getByRole("button", { name: "Favorita: X" }).querySelector("svg");
    expect(icon()).toHaveClass("fill-none");
    expect(icon()).not.toHaveClass("text-amber-700");
    rerender(<FavoriteButton title="X" favorite onToggle={() => {}} />);
    expect(icon()).toHaveClass("fill-current", "text-amber-700");
  });

  it("se activa con el teclado", async () => {
    const onToggle = vi.fn();
    render(<FavoriteButton title="X" favorite={false} onToggle={onToggle} />);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Favorita: X" })).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

describe("SongRow con favoritas", () => {
  it("la estrella está fuera del enlace de la canción y entrega la canción", async () => {
    const onToggleFavorite = vi.fn();
    render(<SongRow song={song} favorite={false} onToggleFavorite={onToggleFavorite} />);
    const star = screen.getByRole("button", { name: "Favorita: Cuán Grande" });
    expect(star.closest("a")).toBeNull();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/song/s1");

    await userEvent.click(star);
    expect(onToggleFavorite).toHaveBeenCalledExactlyOnceWith(song);
  });

  it("sin `onToggleFavorite` no hay botón; la estrella fija solo aparece si es favorita", () => {
    const { rerender } = render(<SongRow song={song} favorite />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "En favoritas" })).toBeInTheDocument();
    rerender(<SongRow song={song} />);
    expect(screen.queryByRole("img", { name: "En favoritas" })).not.toBeInTheDocument();
  });

  it("con botón no duplica la estrella fija", () => {
    render(<SongRow song={song} favorite onToggleFavorite={() => {}} />);
    expect(screen.queryByRole("img", { name: "En favoritas" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Favorita: Cuán Grande" })).toHaveAttribute("aria-pressed", "true");
  });
});
