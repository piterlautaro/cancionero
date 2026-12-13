// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ChordPopover } from "./ChordPopover";

describe("ChordPopover (DOM)", () => {
  it("cerrado no muestra nada", () => {
    render(<ChordPopover chord={null} onClose={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("abierto es un diálogo modal con el nombre del acorde y se cierra con Escape", async () => {
    const onClose = vi.fn();
    render(<ChordPopover chord="Am" onClose={onClose} />);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleName("Am");

    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("al cerrarse devuelve el foco al acorde que lo abrió", async () => {
    function Host() {
      const [chord, setChord] = useState<string | null>(null);
      return (
        <>
          <button type="button" onClick={() => setChord("C")}>
            C
          </button>
          <ChordPopover chord={chord} onClose={() => setChord(null)} />
        </>
      );
    }
    render(<Host />);
    const trigger = screen.getByRole("button", { name: "C" });

    await userEvent.click(trigger);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
