// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { FAVORITES_KEY } from "@/lib/keys";
import { favoritesStore } from "@/lib/stores/favorites";
import { SongFavoriteAction } from "./SongFavoriteAction";

beforeEach(() => {
  favoritesStore.set([]);
  localStorage.clear();
});

describe("SongFavoriteAction", () => {
  it("alterna la favorita de la canción y la persiste", async () => {
    render(<SongFavoriteAction song={{ id: "s1", title: "Cuan Grande" }} />);
    const button = screen.getByRole("button", { name: "Favorita: Cuan Grande" });
    expect(button).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "null")).toEqual(["s1"]);

    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "null")).toEqual([]);
  });

  it("comparte el estado con el resto de la app (mismo store)", async () => {
    render(<SongFavoriteAction song={{ id: "s1", title: "A" }} />);
    favoritesStore.set(["s1"]);
    expect(await screen.findByRole("button", { name: "Favorita: A", pressed: true })).toBeInTheDocument();
  });
});
