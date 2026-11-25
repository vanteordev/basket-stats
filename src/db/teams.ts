import type { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

// La lógica de temporadas vive en lib/seasons (pura y con pruebas); se reexporta por comodidad
export { currentSeason } from '@/lib/seasons';

export const CATEGORIES = [
  { value: 'infantil', label: 'Infantil' },
  { value: 'cadete', label: 'Cadete' },
  { value: 'junior', label: 'Junior' },
  { value: 'senior', label: 'Sénior' },
  { value: 'otra', label: 'Otra' },
] as const;
export type Category = (typeof CATEGORIES)[number]['value'];

export const GENDERS = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'mixto', label: 'Mixto' },
] as const;
export type Gender = (typeof GENDERS)[number]['value'];

export type Team = {
  id: string;
  name: string;
  category: Category;
  category_other: string | null;
  gender: Gender | null;
  club: string | null;
  competition: string | null;
  coach: string | null;
  assistants: string | null;
  color: string;
  logo_path: string | null;
  created_at: string;
  updated_at: string;
};

export type NewTeamInput = {
  name: string;
  category: Category;
  categoryOther?: string;
  gender?: Gender | null;
  club?: string;
  competition?: string;
  coach?: string;
  assistants?: string;
  color: string;
  logoPath?: string | null;
  seasonName: string;
  seasonStartYear: number;
};

/** Texto vacío → NULL en la base de datos */
const orNull = (v?: string | null) => (v && v.trim() ? v.trim() : null);

/** Crea el equipo + su primera temporada y lo marca como último equipo abierto. */
export async function createTeam(db: SQLiteDatabase, input: NewTeamInput): Promise<string> {
  const teamId = Crypto.randomUUID();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO teams (id, name, category, category_other, gender, club, competition,
                          coach, assistants, color, logo_path, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        teamId,
        input.name.trim(),
        input.category,
        input.category === 'otra' ? orNull(input.categoryOther) : null,
        input.gender ?? null,
        orNull(input.club),
        orNull(input.competition),
        orNull(input.coach),
        orNull(input.assistants),
        input.color,
        input.logoPath ?? null,
        now,
        now,
      ],
    );
    await db.runAsync(
      `INSERT INTO seasons (id, team_id, name, start_year, created_at) VALUES (?, ?, ?, ?, ?)`,
      [Crypto.randomUUID(), teamId, input.seasonName.trim(), input.seasonStartYear, now],
    );
    await setSetting(db, 'last_team_id', teamId);
  });

  return teamId;
}

export async function getTeam(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<Team>('SELECT * FROM teams WHERE id = ?', [id]);
}

export type TeamListItem = Team & { season_name: string | null };

/** Todos los equipos con el nombre de su temporada más reciente, ordenados por nombre. */
export async function listTeams(db: SQLiteDatabase) {
  return db.getAllAsync<TeamListItem>(
    `SELECT t.*,
            (SELECT s.name FROM seasons s WHERE s.team_id = t.id
              ORDER BY s.start_year DESC LIMIT 1) AS season_name
       FROM teams t
      ORDER BY t.name COLLATE NOCASE`,
  );
}

/** Temporada más reciente del equipo (la que se usa por defecto). */
export async function getCurrentSeason(db: SQLiteDatabase, teamId: string) {
  return db.getFirstAsync<{ id: string; name: string; start_year: number }>(
    'SELECT id, name, start_year FROM seasons WHERE team_id = ? ORDER BY start_year DESC LIMIT 1',
    [teamId],
  );
}

export type TeamUpdateInput = Omit<NewTeamInput, 'seasonName' | 'seasonStartYear'>;

/** Actualiza los datos del equipo (la temporada se gestiona aparte). */
export async function updateTeam(db: SQLiteDatabase, id: string, input: TeamUpdateInput) {
  await db.runAsync(
    `UPDATE teams SET name = ?, category = ?, category_other = ?, gender = ?, club = ?,
            competition = ?, coach = ?, assistants = ?, color = ?, logo_path = ?, updated_at = ?
      WHERE id = ?`,
    [
      input.name.trim(),
      input.category,
      input.category === 'otra' ? orNull(input.categoryOther) : null,
      input.gender ?? null,
      orNull(input.club),
      orNull(input.competition),
      orNull(input.coach),
      orNull(input.assistants),
      input.color,
      input.logoPath ?? null,
      new Date().toISOString(),
      id,
    ],
  );
}

/**
 * Borra el equipo y TODO lo que cuelga de él (temporadas, jugadores, plantillas y partidos,
 * vía ON DELETE CASCADE).
 * Devuelve las rutas de las imágenes (escudo + fotos de jugadores) para que quien llama
 * borre también los archivos.
 */
export async function deleteTeam(db: SQLiteDatabase, id: string): Promise<string[]> {
  const team = await getTeam(db, id);
  const photos = await db.getAllAsync<{ photo_path: string }>(
    'SELECT photo_path FROM players WHERE team_id = ? AND photo_path IS NOT NULL',
    [id],
  );
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM teams WHERE id = ?', [id]);
    if ((await getSetting(db, 'last_team_id')) === id) {
      await setSetting(db, 'last_team_id', null);
    }
  });
  return [team?.logo_path, ...photos.map((p) => p.photo_path)].filter((p): p is string => !!p);
}

/** Borra TODOS los datos de la app (equipos y todo lo que cuelga, y ajustes). */
export async function deleteAllData(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM teams');
    await db.runAsync('DELETE FROM settings');
  });
}

/** Temporadas del equipo, de la más reciente a la más antigua, con cuántos jugadores y partidos tiene */
export type SeasonListItem = {
  id: string;
  name: string;
  start_year: number;
  players: number;
  matches: number;
};

export async function listSeasons(db: SQLiteDatabase, teamId: string) {
  return db.getAllAsync<SeasonListItem>(
    `SELECT s.id, s.name, s.start_year,
            (SELECT COUNT(*) FROM season_players sp WHERE sp.season_id = s.id AND sp.active = 1) AS players,
            (SELECT COUNT(*) FROM matches m WHERE m.season_id = s.id) AS matches
       FROM seasons s
      WHERE s.team_id = ?
      ORDER BY s.start_year DESC`,
    [teamId],
  );
}

export async function getSeason(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<{ id: string; name: string; start_year: number }>(
    'SELECT id, name, start_year FROM seasons WHERE id = ?',
    [id],
  );
}

/**
 * Crea una temporada nueva y copia a ella los jugadores que siguen (con su dorsal).
 * Devuelve el id de la temporada.
 */
export async function createSeason(
  db: SQLiteDatabase,
  teamId: string,
  season: { name: string; startYear: number },
  carryOver: { playerId: string; number: string }[],
) {
  const seasonId = Crypto.randomUUID();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO seasons (id, team_id, name, start_year, created_at) VALUES (?, ?, ?, ?, ?)',
      [seasonId, teamId, season.name, season.startYear, new Date().toISOString()],
    );
    for (const p of carryOver) {
      await db.runAsync('INSERT INTO season_players (season_id, player_id, number) VALUES (?, ?, ?)', [
        seasonId,
        p.playerId,
        p.number,
      ]);
    }
  });
  return seasonId;
}

/** Borra una temporada con su plantilla y sus partidos (los jugadores siguen en el equipo). */
export async function deleteSeason(db: SQLiteDatabase, seasonId: string) {
  await db.runAsync('DELETE FROM seasons WHERE id = ?', [seasonId]);
}

export async function countTeams(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM teams');
  return row?.n ?? 0;
}

/**
 * Equipo que se abre al arrancar la app: el último usado o, si no existe, el más reciente.
 * Devuelve null si no hay ningún equipo (→ primer uso: bienvenida).
 */
export async function getStartupTeam(db: SQLiteDatabase): Promise<Team | null> {
  const lastId = await getSetting(db, 'last_team_id');
  if (lastId) {
    const team = await getTeam(db, lastId);
    if (team) return team;
  }
  return db.getFirstAsync<Team>('SELECT * FROM teams ORDER BY created_at DESC LIMIT 1');
}

export function categoryLabel(team: Pick<Team, 'category' | 'category_other'>) {
  if (team.category === 'otra') return team.category_other || 'Otra';
  return CATEGORIES.find((c) => c.value === team.category)?.label ?? team.category;
}

// --- Ajustes clave/valor -----------------------------------------------------

export async function getSetting(db: SQLiteDatabase, key: string) {
  const row = await db.getFirstAsync<{ value: string | null }>(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string | null) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
}
