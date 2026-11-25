/**
 * Formato del archivo de copia de seguridad (funcionalidad 10, PROYECTO.md §5). Lógica pura →
 * __tests__/backup-test.ts.
 *
 * Un único archivo de texto (JSON) que termina en ".basketstats" con:
 * - las filas de todas las tablas (equipos, temporadas, jugadores, partidos, jugadas, entrenamientos
 *   y ajustes), con las rutas de las imágenes en forma relativa ("images/players/<uuid>.jpg");
 * - las imágenes (escudos y fotos) en base64.
 * Se guarda la versión de la BD con que se hizo: una copia de una versión MÁS NUEVA de la app no se
 * puede abrir (hay que actualizar); una más antigua sí (las columnas nuevas toman su valor por defecto).
 */

export const BACKUP_FORMAT = 'basketstats-backup';
export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_EXTENSION = 'basketstats';

/** Tablas que entran en la copia, en orden de inserción (primero las de las que dependen otras) */
export const BACKUP_TABLES = [
  'teams',
  'seasons',
  'players',
  'season_players',
  'matches',
  'match_players',
  'events',
  'trainings',
  'settings',
] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

/**
 * Ajustes que son de ESTE móvil y no viajan en la copia:
 * - lock_id: el bloqueo con PIN (el PIN está en el llavero del móvil, no en la BD);
 * - last_backup_at / backup_snooze_until: el recordatorio de copia;
 * - dev_trial_started_at: la suscripción simulada (la real irá con la cuenta de la tienda).
 */
export const DEVICE_SETTINGS = ['lock_id', 'last_backup_at', 'backup_snooze_until', 'dev_trial_started_at'];

export type Row = Record<string, unknown>;

export type BackupSummary = {
  teams: number;
  players: number;
  matches: number;
  trainings: number;
  images: number;
  teamNames: string[];
};

export type BackupFile = {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  dbVersion: number;
  createdAt: string;
  summary: BackupSummary;
  tables: Partial<Record<BackupTable, Row[]>>;
  /** "images/players/<uuid>.jpg" → contenido en base64 */
  images: Record<string, string>;
};

export function summarize(tables: Partial<Record<BackupTable, Row[]>>, images: Record<string, string>): BackupSummary {
  return {
    teams: tables.teams?.length ?? 0,
    players: tables.players?.length ?? 0,
    matches: tables.matches?.length ?? 0,
    trainings: tables.trainings?.length ?? 0,
    images: Object.keys(images).length,
    teamNames: (tables.teams ?? []).map((t) => String(t.name ?? '')).filter(Boolean),
  };
}

export function buildBackup(
  tables: Partial<Record<BackupTable, Row[]>>,
  images: Record<string, string>,
  dbVersion: number,
  createdAt: Date,
): BackupFile {
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    dbVersion,
    createdAt: createdAt.toISOString(),
    summary: summarize(tables, images),
    tables,
    images,
  };
}

/** "BasketStats-copia-2026-11-25.basketstats" */
export function backupFileName(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `BasketStats-copia-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.${BACKUP_EXTENSION}`;
}

export type ParseResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; reason: 'not_backup' | 'too_new' | 'corrupt' };

/** Lee y comprueba un archivo de copia. Nunca lanza: devuelve el motivo si no vale. */
export function parseBackup(text: string, currentDbVersion: number): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'not_backup' };
  }
  if (!data || typeof data !== 'object' || (data as { format?: unknown }).format !== BACKUP_FORMAT) {
    return { ok: false, reason: 'not_backup' };
  }
  const b = data as Partial<BackupFile>;
  if (typeof b.formatVersion !== 'number' || typeof b.dbVersion !== 'number') return { ok: false, reason: 'corrupt' };
  if (b.formatVersion > BACKUP_FORMAT_VERSION || b.dbVersion > currentDbVersion) return { ok: false, reason: 'too_new' };
  if (!b.tables || typeof b.tables !== 'object' || !Array.isArray(b.tables.teams)) return { ok: false, reason: 'corrupt' };
  for (const t of Object.values(b.tables)) if (!Array.isArray(t)) return { ok: false, reason: 'corrupt' };
  const images = b.images && typeof b.images === 'object' ? b.images : {};
  for (const v of Object.values(images)) if (typeof v !== 'string') return { ok: false, reason: 'corrupt' };

  const backup: BackupFile = {
    format: BACKUP_FORMAT,
    formatVersion: b.formatVersion,
    dbVersion: b.dbVersion,
    createdAt: typeof b.createdAt === 'string' ? b.createdAt : new Date(0).toISOString(),
    tables: b.tables,
    images,
    summary: summarize(b.tables, images),
  };
  return { ok: true, backup };
}

export const PARSE_ERROR_TEXT: Record<'not_backup' | 'too_new' | 'corrupt', { title: string; message: string }> = {
  not_backup: {
    title: 'No es una copia de Basket Stats',
    message: 'El archivo elegido no es una copia de seguridad de la app. Busca el archivo que termina en «.basketstats».',
  },
  too_new: {
    title: 'Copia de una versión más nueva',
    message: 'Esta copia se hizo con una versión más nueva de la app. Actualiza la app desde la tienda y vuelve a intentarlo.',
  },
  corrupt: {
    title: 'La copia está dañada',
    message: 'No se ha podido leer el archivo. Prueba con otra copia o vuelve a crearla en el otro móvil.',
  },
};

/** Días tras los que se recuerda hacer copia */
export const BACKUP_REMINDER_DAYS = 15;
/** "Ahora no" en el aviso: no volver a avisar en estos días */
export const BACKUP_SNOOZE_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * ¿Toca recordar la copia? Devuelve los días sin copia (contando desde la última copia o, si nunca
 * se hizo, desde que se creó el primer equipo) o null si no hay que avisar.
 */
export function backupReminderDays(input: {
  enabled: boolean;
  lastBackupAt: string | null;
  firstDataAt: string | null;
  snoozeUntil: string | null;
  now: number;
}): number | null {
  if (!input.enabled || !input.firstDataAt) return null;
  if (input.snoozeUntil && input.now < new Date(input.snoozeUntil).getTime()) return null;
  const base = new Date(input.lastBackupAt ?? input.firstDataAt).getTime();
  if (Number.isNaN(base)) return null;
  const days = Math.floor((input.now - base) / DAY_MS);
  return days >= BACKUP_REMINDER_DAYS ? days : null;
}

export function snoozeUntil(now: number): string {
  return new Date(now + BACKUP_SNOOZE_DAYS * DAY_MS).toISOString();
}
