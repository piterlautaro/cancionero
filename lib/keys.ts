/** Claves de persistencia. Archivo sin React para poder importarlo desde Server Components. */
export const STORAGE_PREFIX = "cancionero_";

export const THEME_KEY = `${STORAGE_PREFIX}theme`;
export const PREFERENCES_KEY = `${STORAGE_PREFIX}preferences`;
export const SETLISTS_KEY = `${STORAGE_PREFIX}setlists`;
export const RECENT_SONGS_KEY = `${STORAGE_PREFIX}recent_songs`;
/** Ids de las canciones marcadas como favoritas por el usuario. */
export const FAVORITES_KEY = `${STORAGE_PREFIX}favorites`;
/** Sidebar del Modo Atril anclada (`true`/`false`; el mismo texto que escribía la versión estática). */
export const LIVE_SIDEBAR_PINNED_KEY = `${STORAGE_PREFIX}live_sidebar_pinned`;
/** Tono (semitonos) y capo elegidos por canción, solo los que difieren de los valores de partida. */
export const SONG_SETTINGS_KEY = `${STORAGE_PREFIX}song_settings`;
