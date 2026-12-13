import { FAVORITES_KEY, PREFERENCES_KEY, RECENT_SONGS_KEY, SETLISTS_KEY, STORAGE_PREFIX, THEME_KEY } from "./keys";

/** Lógica pura del respaldo de datos (sin React ni storage). */

export const BACKUP_APP = "cancionero";
export const BACKUP_VERSION = 1;

export type BackupData = Record<string, unknown>;

export type BackupFile = {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  data: BackupData;
};

export type ImportMode = "merge" | "replace";

export type ParseResult =
  | { ok: true; backup: BackupFile; ignoredKeys: string[] }
  | { ok: false; error: string };

export type ImportPlan = {
  /** Claves a escribir con su valor. */
  writes: BackupData;
  /** Claves existentes a borrar (solo en modo `replace`). */
  removals: string[];
};

export function isBackupKey(key: string): boolean {
  return key.startsWith(STORAGE_PREFIX) && key.length > STORAGE_PREFIX.length;
}

/** Construye el respaldo a partir de `[clave, valor]`; descarta claves ajenas a la app. */
export function createBackup(entries: Iterable<readonly [string, unknown]>, now: Date = new Date()): BackupFile {
  const data: BackupData = {};
  for (const [key, value] of entries) {
    if (isBackupKey(key) && value !== undefined) data[key] = value;
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
}

/**
 * Forma mínima que debe tener el valor de cada clave conocida; las demás claves se aceptan tal cual. Las
 * preferencias de solo presentación (p. ej. la sidebar anclada del Modo Atril) no se validan aquí: su store las
 * sanea al leerlas y un valor raro no debe impedir restaurar setlists y demás datos válidos del archivo.
 */
const KNOWN_VALIDATORS: Record<string, (value: unknown) => boolean> = {
  [THEME_KEY]: (v) => v === "dark" || v === "light",
  [PREFERENCES_KEY]: (v) => isPlainObject(v),
  [SETLISTS_KEY]: (v) => isPlainObject(v) && Array.isArray(v.setlists),
  [RECENT_SONGS_KEY]: (v) => Array.isArray(v),
  [FAVORITES_KEY]: (v) => Array.isArray(v),
};

/**
 * Interpreta el texto crudo de una clave para exportarlo. Devuelve `undefined` (se omite) si no se
 * puede interpretar o si una clave conocida no cumple el formato que exige la importación, para que
 * el archivo exportado siempre sea importable. El tema heredado `dark`/`light` (sin comillas, aún
 * aceptado por el layout) se convierte al formato JSON actual.
 */
export function parseStoredValue(key: string, raw: string | null): unknown {
  if (raw === null) return undefined;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    value = key === THEME_KEY && (raw === "dark" || raw === "light") ? raw : undefined;
  }
  if (value === undefined) return undefined;
  const valid = KNOWN_VALIDATORS[key];
  return valid && !valid(value) ? undefined : value;
}

export function backupFilename(now: Date = new Date()): string {
  return `respaldo-cancionero-${now.toISOString().slice(0, 10)}.json`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Valida el texto de un archivo de respaldo. Las claves sin prefijo `cancionero_` se ignoran. */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "El archivo no es un JSON válido." };
  }
  if (!isPlainObject(raw) || raw.app !== BACKUP_APP) {
    return { ok: false, error: "El archivo no es un respaldo de Cancionero." };
  }
  if (typeof raw.version !== "number" || !Number.isInteger(raw.version) || raw.version < 1) {
    return { ok: false, error: "El respaldo no indica una versión válida." };
  }
  if (raw.version > BACKUP_VERSION) {
    return { ok: false, error: "El respaldo es de una versión más nueva de la app." };
  }
  if (!isPlainObject(raw.data)) {
    return { ok: false, error: "El respaldo no contiene datos." };
  }

  const data: BackupData = {};
  const ignoredKeys: string[] = [];
  for (const [key, value] of Object.entries(raw.data)) {
    if (!isBackupKey(key)) {
      ignoredKeys.push(key);
      continue;
    }
    if (KNOWN_VALIDATORS[key] && !KNOWN_VALIDATORS[key](value)) {
      return { ok: false, error: `El valor de «${key}» no tiene el formato esperado.` };
    }
    Object.defineProperty(data, key, { value, enumerable: true, writable: true, configurable: true });
  }
  if (Object.keys(data).length === 0) {
    return { ok: false, error: "El respaldo no contiene datos de Cancionero." };
  }
  const exportedAt = typeof raw.exportedAt === "string" ? raw.exportedAt : "";
  return { ok: true, backup: { app: BACKUP_APP, version: raw.version, exportedAt, data }, ignoredKeys };
}

/** Calcula qué escribir y qué borrar. `merge` conserva lo local; `replace` borra lo que no venga en el respaldo. */
export function planImport(currentKeys: readonly string[], backup: BackupFile, mode: ImportMode): ImportPlan {
  const writes: BackupData = {};
  for (const [key, value] of Object.entries(backup.data)) {
    if (isBackupKey(key)) writes[key] = value;
  }
  const removals =
    mode === "replace" ? currentKeys.filter((key) => isBackupKey(key) && !(key in writes)) : [];
  return { writes, removals };
}

export type ImportIO = {
  /** Texto crudo guardado; `null` si la clave no existe. */
  readRaw: (key: string) => string | null;
  writeJSON: (key: string, value: unknown) => boolean;
  /** Restaura el texto original tal cual, sin volver a serializarlo. */
  writeRaw: (key: string, raw: string) => boolean;
  remove: (key: string) => boolean;
};

export type ApplyResult =
  | { ok: true }
  /** Una escritura falló: se revirtió lo anterior y no se borró nada. */
  | { ok: false; stage: "write"; rollbackFailed: string[] }
  /** Todo se escribió, pero no se pudieron borrar algunas claves (modo `replace`). */
  | { ok: false; stage: "remove"; removalFailed: string[] };

/**
 * Aplica el plan: escribe primero y borra solo si todas las escrituras tuvieron éxito.
 * Si una escritura falla, revierte (primero borra las claves que no existían, que libera
 * espacio, y luego restaura el texto original del resto en orden inverso) y reporta lo que
 * no pudo restaurar.
 */
export function applyImportPlan(plan: ImportPlan, io: ImportIO): ApplyResult {
  const previous: Array<[string, string | null]> = [];
  let failed = false;
  for (const [key, value] of Object.entries(plan.writes)) {
    previous.push([key, io.readRaw(key)]);
    if (!io.writeJSON(key, value)) {
      failed = true;
      break;
    }
  }
  if (!failed) {
    const removalFailed = plan.removals.filter((key) => !io.remove(key));
    return removalFailed.length === 0 ? { ok: true } : { ok: false, stage: "remove", removalFailed };
  }

  const rollbackFailed: string[] = [];
  for (const [key, old] of previous) {
    if (old === null && !io.remove(key)) rollbackFailed.push(key);
  }
  for (const [key, old] of [...previous].reverse()) {
    if (old !== null && !io.writeRaw(key, old)) rollbackFailed.push(key);
  }
  return { ok: false, stage: "write", rollbackFailed };
}
