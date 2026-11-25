import type { SQLiteDatabase } from 'expo-sqlite';

/** Nombre del archivo de base de datos dentro del dispositivo */
export const DATABASE_NAME = 'basketstats.db';

/**
 * Versión actual del esquema. Cada vez que se cambie la estructura de las tablas:
 *  1. Subir este número.
 *  2. Añadir un bloque `if (version < N)` en `migrateDbIfNeeded` con los cambios.
 * Así los usuarios que ya tienen datos se actualizan sin perderlos.
 */
export const DATABASE_VERSION = 3;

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

  if (version < 2) {
    await db.execAsync(`
      -- Jugadores: pertenecen al EQUIPO y se conservan entre temporadas (historial acumulado)
      CREATE TABLE IF NOT EXISTS players (
        id           TEXT PRIMARY KEY NOT NULL,
        team_id      TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        first_name   TEXT NOT NULL,
        last_name    TEXT,
        nickname     TEXT,                   -- nombre corto que se ve en el partido
        photo_path   TEXT,
        position     TEXT,                   -- 'base' | 'escolta' | 'alero' | 'ala_pivot' | 'pivot'
        birth_date   TEXT,                   -- 'aaaa-mm-dd'
        height_cm    INTEGER,
        weight_kg    INTEGER,
        hand         TEXT,                   -- 'diestro' | 'zurdo' | 'ambidiestro'
        notes        TEXT,
        created_at   TEXT NOT NULL,
        updated_at   TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_players_team ON players(team_id);

      -- Plantilla de cada temporada (quién juega ese año y con qué dorsal)
      CREATE TABLE IF NOT EXISTS season_players (
        season_id    TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
        player_id    TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        number       TEXT NOT NULL,          -- texto para admitir "0" y "00"
        PRIMARY KEY (season_id, player_id)
      );
      CREATE INDEX IF NOT EXISTS idx_season_players_player ON season_players(player_id);

      -- Partidos (de momento solo la preparación; el directo añadirá eventos jugada a jugada)
      CREATE TABLE IF NOT EXISTS matches (
        id                TEXT PRIMARY KEY NOT NULL,
        team_id           TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        season_id         TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
        opponent          TEXT NOT NULL,
        date              TEXT NOT NULL,     -- 'aaaa-mm-dd'
        time              TEXT,              -- 'hh:mm'
        is_home           INTEGER NOT NULL,  -- 1 = local, 0 = visitante
        match_type        TEXT NOT NULL,     -- 'liga' | 'copa' | 'playoff' | 'torneo' | 'amistoso'
        venue             TEXT,
        status            TEXT NOT NULL,     -- 'pendiente' | 'en_juego' | 'finalizado'
        opponent_mode     TEXT NOT NULL,     -- 'jugadores' | 'equipo' | 'marcador'
        stats_template    TEXT NOT NULL,     -- 'basico' | 'completo' | 'personalizado'
        periods           INTEGER NOT NULL,
        period_minutes    INTEGER NOT NULL,
        overtime_minutes  INTEGER NOT NULL,
        our_score         INTEGER,
        their_score       INTEGER,
        created_at        TEXT NOT NULL,
        updated_at        TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_matches_team_season ON matches(team_id, season_id);

      -- Convocatoria de cada partido y quinteto inicial
      CREATE TABLE IF NOT EXISTS match_players (
        match_id     TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
        player_id    TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        number       TEXT NOT NULL,          -- dorsal con el que juega ese partido
        is_starter   INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (match_id, player_id)
      );
    `);
    version = 2;
  }

  if (version < 3) {
    await db.execAsync(`
      -- Partido en directo: estadísticas activas, reloj (sobrevive a cierres de la app) y vídeo (v2)
      ALTER TABLE matches ADD COLUMN stats_config TEXT;          -- JSON con las StatKey activas
      ALTER TABLE matches ADD COLUMN current_period INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE matches ADD COLUMN clock_remaining_ms INTEGER;  -- lo que quedaba al parar/arrancar
      ALTER TABLE matches ADD COLUMN clock_started_at TEXT;       -- hora real al arrancar (NULL = parado)
      ALTER TABLE matches ADD COLUMN finished_at TEXT;
      ALTER TABLE matches ADD COLUMN video_url TEXT;              -- YouTube / Drive / archivo
      ALTER TABLE matches ADD COLUMN video_offset_ms INTEGER;     -- ms de vídeo = ms reales + offset

      -- Dar de baja ya no borra la fila: se marca inactiva y se conserva el dorsal
      ALTER TABLE season_players ADD COLUMN active INTEGER NOT NULL DEFAULT 1;

      -- Jugada a jugada
      CREATE TABLE IF NOT EXISTS events (
        id          TEXT PRIMARY KEY NOT NULL,
        match_id    TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
        seq         REAL NOT NULL,          -- orden (real para poder insertar entre dos jugadas)
        period      INTEGER NOT NULL,
        clock_ms    INTEGER NOT NULL,       -- tiempo que queda en el periodo
        team        TEXT NOT NULL,          -- 'us' | 'them'
        player_id   TEXT REFERENCES players(id) ON DELETE SET NULL,
        opp_number  TEXT,                   -- dorsal rival
        type        TEXT NOT NULL,          -- fg2, fg3, ft, reb_of, …, lineup, period_start, period_end
        made        INTEGER,
        x           REAL,
        y           REAL,
        extra       TEXT,                   -- JSON (lineup → {"onCourt": [...]})
        wall_time   TEXT NOT NULL           -- hora real del dispositivo (sincronizar vídeo)
      );
      CREATE INDEX IF NOT EXISTS idx_events_match ON events(match_id, seq);

      -- Entrenamientos planificados (v2)
      CREATE TABLE IF NOT EXISTS trainings (
        id            TEXT PRIMARY KEY NOT NULL,
        team_id       TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        date          TEXT NOT NULL,        -- 'aaaa-mm-dd'
        attendance    INTEGER NOT NULL,
        duration_min  INTEGER NOT NULL,
        drills        TEXT NOT NULL,        -- JSON [{id, minutes}]
        notes         TEXT,
        created_at    TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_trainings_team ON trainings(team_id, date);
    `);
    version = 3;
  }

  // Futuras migraciones:
  // if (version < 4) { await db.execAsync(`ALTER TABLE ...`); version = 4; }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
