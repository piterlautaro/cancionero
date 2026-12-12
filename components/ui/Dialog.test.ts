import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Drawer, Modal } from "./index";

describe("Modal/Drawer (SSR)", () => {
  it("cerrado no renderiza nada", () => {
    const html = renderToString(
      createElement(Modal, { open: false, onClose: () => {}, title: "Hola" }),
    );
    expect(html).toBe("");
  });
  it("abierto difiere el render al cliente (sin desajuste de hidratación)", () => {
    for (const C of [Modal, Drawer]) {
      expect(renderToString(createElement(C, { open: true, onClose: () => {}, title: "Hola" }))).toBe("");
    }
  });
});
