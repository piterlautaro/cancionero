// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareSetlistModal } from "./ShareSetlistModal";

afterEach(cleanup);

const URL_ = "https://app.test/shared-setlist/abc";

describe("ShareSetlistModal", () => {
  it("ofrece WhatsApp con el mensaje por defecto", () => {
    render(<ShareSetlistModal open onClose={() => {}} name="Domingo" url={URL_} />);
    const link = screen.getByRole("link", { name: /WhatsApp/ });
    const text = new URL(link.getAttribute("href")!).searchParams.get("text");
    expect(text).toBe(`Te comparto la siguiente setlist: Domingo. Ábrela aquí: ${URL_}`);
  });
  it("copia el enlace y lo confirma", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<ShareSetlistModal open onClose={() => {}} name="Domingo" url={URL_} />);
    fireEvent.click(screen.getByRole("button", { name: /Copiar enlace/ }));
    await waitFor(() => expect(screen.getByText("Enlace copiado")).toBeTruthy());
    expect(writeText).toHaveBeenCalledWith(URL_);
  });
});
