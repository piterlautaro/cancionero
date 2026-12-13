// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { reportSave } from "@/lib/save-status";
import { STORAGE_WARNING_TEXT, StorageWarning, StorageWarningView } from "./StorageWarning";

afterEach(() => {
  act(() => {
    reportSave("cancionero_a", true);
    reportSave("cancionero_b", true);
  });
});

describe("StorageWarning", () => {
  it("no muestra nada mientras todo se guarda", () => {
    render(<StorageWarning />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("avisa cuando una escritura falla, dentro de un landmark con nombre", () => {
    render(<StorageWarning />);
    act(() => reportSave("cancionero_a", false));
    expect(screen.getByRole("alert")).toHaveTextContent(STORAGE_WARNING_TEXT);
    expect(screen.getByRole("complementary", { name: "Aviso de almacenamiento" })).toContainElement(
      screen.getByRole("alert"),
    );
  });

  it("sigue activo hasta que se guarden todas las claves que fallaron", () => {
    render(<StorageWarning />);
    act(() => {
      reportSave("cancionero_a", false);
      reportSave("cancionero_b", false);
    });
    act(() => reportSave("cancionero_a", true));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    act(() => reportSave("cancionero_b", true));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("la vista presentacional respeta `show`", () => {
    const { rerender } = render(<StorageWarningView show={false} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    rerender(<StorageWarningView show />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
