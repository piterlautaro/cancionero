import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    // `lib/` y las pruebas SSR corren en `node`. Una prueba de componente pide el DOM por archivo,
    // con `// @vitest-environment jsdom` en la primera línea de su `*.test.tsx`.
    environment: "node",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", "legacy", ".next"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
