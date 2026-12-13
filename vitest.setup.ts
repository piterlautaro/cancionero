import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";

// Solo actúa en archivos con entorno DOM (`// @vitest-environment jsdom`): las pruebas de `lib/` siguen
// en `node` sin cargar React. Los matchers de jest-dom (`toBeInTheDocument`, `toHaveFocus`…) vienen del import.
afterEach(async () => {
  if (typeof document === "undefined") return;
  // Limpia el DOM entre pruebas (Testing Library no lo hace sola sin `globals: true`).
  const { cleanup } = await import("@testing-library/react");
  cleanup();
});
