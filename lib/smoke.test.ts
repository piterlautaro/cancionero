import { expect, it } from "vitest";

it("vitest funciona", () => {
  expect(1 + 1).toBe(2);
});

it("las pruebas de lib/ corren en node, sin DOM (el DOM se pide por archivo en los *.test.tsx)", () => {
  expect(typeof document).toBe("undefined");
  expect(typeof window).toBe("undefined");
});
