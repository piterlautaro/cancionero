// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "./Footer";

describe("Footer", () => {
  it("muestra el crédito con enlace externo seguro", () => {
    render(<Footer />);
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Desarrollado por Piterlautaro");
    const link = screen.getByRole("link", { name: "Piterlautaro" });
    expect(link).toHaveAttribute("href", "https://www.piterlautaro.com/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });
});
