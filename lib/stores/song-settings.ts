import { SONG_SETTINGS_KEY } from "@/lib/keys";
import { sanitizeSongSettings, type SongSettingsMap } from "@/lib/song-settings";
import { createPersistedStore } from "./create-store";

export const songSettingsStore = createPersistedStore<SongSettingsMap>({
  key: SONG_SETTINGS_KEY,
  initial: {},
  sanitize: sanitizeSongSettings,
});

export function useSongSettings() {
  return songSettingsStore.useStore();
}
