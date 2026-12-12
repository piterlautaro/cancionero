import { describe, expect, it } from "vitest";
import { DEFAULT_SONG_REQUEST_URL, resolveSongRequestUrl } from "./community";

describe("resolveSongRequestUrl", () => {
  it("usa el valor por defecto si falta o está vacío", () => {
    expect(resolveSongRequestUrl(undefined)).toBe(DEFAULT_SONG_REQUEST_URL);
    expect(resolveSongRequestUrl(null)).toBe(DEFAULT_SONG_REQUEST_URL);
    expect(resolveSongRequestUrl("  ")).toBe(DEFAULT_SONG_REQUEST_URL);
  });
  it("acepta una URL https", () => {
    expect(resolveSongRequestUrl("https://docs.google.com/forms/d/e/abc/viewform")).toBe(
      "https://docs.google.com/forms/d/e/abc/viewform",
    );
  });
  it("rechaza esquemas no https y valores inválidos", () => {
    expect(resolveSongRequestUrl("http://example.com")).toBe(DEFAULT_SONG_REQUEST_URL);
    expect(resolveSongRequestUrl("javascript:alert(1)")).toBe(DEFAULT_SONG_REQUEST_URL);
    expect(resolveSongRequestUrl("no es url")).toBe(DEFAULT_SONG_REQUEST_URL);
  });
});
