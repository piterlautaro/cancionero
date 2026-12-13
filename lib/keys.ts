/** Claves de persistencia. Archivo sin React para poder importarlo desde Server Components. */
export const STORAGE_PREFIX = "cancionero_";

export const THEME_KEY = `${STORAGE_PREFIX}theme`;
export const PREFERENCES_KEY = `${STORAGE_PREFIX}preferences`;
export const SETLISTS_KEY = `${STORAGE_PREFIX}setlists`;
export const RECENT_SONGS_KEY = `${STORAGE_PREFIX}recent_songs`;
/** Sidebar del Modo Atril anclada (`true`/`false`; el mismo texto que escribía la versión estática). */
export const LIVE_SIDEBAR_PINNED_KEY = `${STORAGE_PREFIX}live_sidebar_pinned`;
