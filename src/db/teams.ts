import type { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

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

/**
 * Temporada actual según la fecha: a partir de julio ya cuenta la siguiente
 * (en julio/agosto se preparan las plantillas de la temporada que empieza en septiembre).
 */
export function currentSeason(date = new Date()) {
  const year = date.getFullYear();
  const startYear = date.getMonth() >= 6 ? year : year - 1; // getMonth(): 0 = enero, 6 = julio
  const name = `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')}`;
  return { name, startYear };
}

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
