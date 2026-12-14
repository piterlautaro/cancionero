// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { SONG_SETTINGS_KEY } from "@/lib/keys";
import { songSettingsStore } from "@/lib/stores/song-settings";
import { useSongViewState } from "./useSongViewState";

const stored = () => JSON.parse(localStorage.getItem(SONG_SETTINGS_KEY) ?? "null");

beforeEach(() => {
  songSettingsStore.set({});
  localStorage.clear();
});

describe("useSongViewState con persistId", () => {
  it("guarda tono y capo en localStorage al cambiarlos", () => {
    const { result } = renderHook(() => useSongViewState({}, { persistId: "s1" }));

    act(() => result.current.stepSemitones(1));
    act(() => result.current.setCapo(3));

    expect(result.current.semitones).toBe(1);
    expect(result.current.capo).toBe(3);
    expect(stored()).toEqual({ s1: { semitones: 1, capo: 3 } });
  });

  it("lee lo guardado al abrir la canción", () => {
    localStorage.setItem(SONG_SETTINGS_KEY, JSON.stringify({ s1: { semitones: -2, capo: 4 }, otra: { semitones: 5, capo: 0 } }));

    const { result } = renderHook(() => useSongViewState({}, { persistId: "s1" }));

    expect(result.current.semitones).toBe(-2);
    expect(result.current.capo).toBe(4);
  });

  it("al volver a los valores de partida borra la entrada", () => {
    const { result } = renderHook(() => useSongViewState({ capo: 2 }, { persistId: "s1" }));
    expect(result.current.capo).toBe(2);

    act(() => result.current.setCapo(5));
    expect(stored()).toEqual({ s1: { semitones: 0, capo: 5 } });

    act(() => result.current.setCapo(2));
    expect(stored()).toEqual({});
  });

  it("sin persistId no toca el storage", () => {
    const { result } = renderHook(() => useSongViewState({}));
    act(() => result.current.stepSemitones(1));
    expect(result.current.semitones).toBe(1);
    expect(localStorage.getItem(SONG_SETTINGS_KEY)).toBeNull();
  });
});
