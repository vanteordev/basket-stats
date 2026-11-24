import type { SQLiteDatabase } from 'expo-sqlite';

/** Nombre del archivo de base de datos dentro del dispositivo */
export const DATABASE_NAME = 'basketstats.db';

/**
 * Versión actual del esquema. Cada vez que se cambie la estructura de las tablas:
 *  1. Subir este número.
 *  2. Añadir un bloque `if (version < N)` en `migrateDbIfNeeded` con los cambios.
 * Así los usuarios que ya tienen datos se actualizan sin perderlos.
 */
const DATABASE_VERSION = 1;

/** Se ejecuta al abrir la app (SQLiteProvider → onInit), antes de mostrar ninguna pantalla. */
export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  // Las claves foráneas se activan en CADA apertura (SQLite no lo recuerda entre sesiones)
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  if (version < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      -- Equipos
      CREATE TABLE IF NOT EXISTS teams (
        id               TEXT PRIMARY KEY NOT NULL,
        name             TEXT NOT NULL,
        category         TEXT NOT NULL,      -- 'infantil' | 'cadete' | 'junior' | 'senior' | 'otra'
        category_other   TEXT,               -- nombre de la categoría si category = 'otra'
        gender           TEXT,               -- 'masculino' | 'femenino' | 'mixto' | NULL
        club             TEXT,
        competition      TEXT,
        coach            TEXT,
        assistants       TEXT,
        color            TEXT NOT NULL,      -- color principal en hex, p. ej. '#1565C0'
        logo_path        TEXT,               -- ruta del escudo en el dispositivo (NULL = genérico)
        created_at       TEXT NOT NULL,
        updated_at       TEXT NOT NULL
      );

      -- Temporadas de cada equipo (2026/27, 2027/28…)
      CREATE TABLE IF NOT EXISTS seasons (
        id           TEXT PRIMARY KEY NOT NULL,
        team_id      TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        name         TEXT NOT NULL,          -- '2026/27'
        start_year   INTEGER NOT NULL,       -- 2026
        created_at   TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_seasons_team ON seasons(team_id);

      -- Ajustes sencillos clave/valor (p. ej. último equipo abierto)
      CREATE TABLE IF NOT EXISTS settings (
        key    TEXT PRIMARY KEY NOT NULL,
        value  TEXT
      );
    `);
    version = 1;
  }

  // Futuras migraciones:
  // if (version < 2) { await db.execAsync(`ALTER TABLE ...`); version = 2; }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
