// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setDeferredPrompt } from "@/components/pwa/installPrompt";
import type { InstallPromptEvent } from "@/lib/pwa";
import { InstallApp } from "./InstallApp";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36";

function setup(userAgent: string, { standalone = false, touch = 5 } = {}) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  Object.defineProperty(navigator, "maxTouchPoints", { value: touch, configurable: true });
  window.matchMedia = vi.fn().mockReturnValue({ matches: standalone }) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  act(() => setDeferredPrompt(null));
  vi.restoreAllMocks();
});

describe("InstallApp", () => {
  it("no aparece en escritorio", () => {
    setup(WINDOWS, { touch: 0 });
    render(<InstallApp />);
    expect(screen.queryByRole("button", { name: "Descargar app" })).not.toBeInTheDocument();
  });

  it("no aparece si la app ya está instalada", () => {
    setup(ANDROID, { standalone: true });
    render(<InstallApp />);
    expect(screen.queryByRole("region", { name: "Instalar la app" })).not.toBeInTheDocument();
  });

  it("en móvil lanza el aviso nativo de instalación", async () => {
    setup(ANDROID);
    const event = Object.assign(new Event("beforeinstallprompt"), {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: "accepted" as const }),
    }) as InstallPromptEvent;
    render(<InstallApp />);
    act(() => setDeferredPrompt(event));
    await userEvent.click(screen.getByRole("button", { name: "Descargar app" }));
    expect(event.prompt).toHaveBeenCalledOnce();
  });

  it("en iPhone explica cómo añadirla a la pantalla de inicio", async () => {
    setup(IPHONE);
    render(<InstallApp />);
    await userEvent.click(screen.getByRole("button", { name: "Descargar app" }));
    expect(screen.getByRole("status")).toHaveTextContent("Añadir a pantalla de inicio");
  });
});
