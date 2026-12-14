// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const importShared = vi.fn();
vi.mock("@/lib/stores/setlists", () => ({ useSetlists: () => [{}, { importShared }] }));

import { SharedSetlistView } from "./SharedSetlistView";

afterEach(cleanup);

const shared = {
  name: "Domingo",
  songIds: ["a", "borrada"],
};

describe("SharedSetlistView", () => {
  it("guarda el setlist solo con las canciones que existen", () => {
    render(<SharedSetlistView shared={shared} songs={[{ id: "a", title: "Canción A", key: "D" }]} />);
    expect(screen.getByRole("heading", { name: "Domingo" })).toBeTruthy();
    expect(screen.getByText(/1 canción del enlace ya no existe/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Guardar setlist" }));
    expect(importShared).toHaveBeenCalledWith("Domingo", [{ songId: "a", key: "D", capo: 0 }]);
    expect(screen.getByRole("link", { name: "Ir a mis setlists" })).toBeTruthy();
  });
});
