// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SetlistHeaderCard } from "./SetlistHeaderCard";

afterEach(cleanup);

const setup = (active: boolean) => {
  const onActivate = vi.fn();
  render(<SetlistHeaderCard name="Domingo" songCount={3} active={active} onActivate={onActivate} onDelete={() => {}} onShare={() => {}} />);
  const link = screen.getByRole("link", { name: /Abrir Modo Atril/ });
  link.addEventListener("click", (e) => e.preventDefault()); // jsdom no navega
  fireEvent.click(link);
  return onActivate;
};

describe("SetlistHeaderCard · Abrir Modo Atril", () => {
  it("marca la lista como activa al abrir el atril si no lo era", () => {
    expect(setup(false)).toHaveBeenCalledTimes(1);
  });
  it("no vuelve a activar una lista que ya es la activa", () => {
    expect(setup(true)).not.toHaveBeenCalled();
  });
});

describe("SetlistHeaderCard · compartir", () => {
  it("el ícono de compartir avisa al contenedor", () => {
    const onShare = vi.fn();
    render(<SetlistHeaderCard name="Domingo" songCount={3} active={false} onActivate={() => {}} onDelete={() => {}} onShare={onShare} />);
    fireEvent.click(screen.getByRole("button", { name: "Compartir setlist: Domingo" }));
    expect(onShare).toHaveBeenCalledTimes(1);
  });
});
