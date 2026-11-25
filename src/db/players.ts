import type { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

export const POSITIONS = [
  { value: 'base', label: 'Base' },
  { value: 'escolta', label: 'Escolta' },
  { value: 'alero', label: 'Alero' },
  { value: 'ala_pivot', label: 'Ala-pívot' },
  { value: 'pivot', label: 'Pívot' },
] as const;
export type Position = (typeof POSITIONS)[number]['value'];

export const HANDS = [
  { value: 'diestro', label: 'Diestro/a' },
  { value: 'zurdo', label: 'Zurdo/a' },
  { value: 'ambidiestro', label: 'Ambidiestro/a' },
] as const;
export type Hand = (typeof HANDS)[number]['value'];

export const positionLabel = (p: Position | null) =>
  POSITIONS.find((x) => x.value === p)?.label ?? null;
export const handLabel = (h: Hand | null) => HANDS.find((x) => x.value === h)?.label ?? null;

export type Player = {
  id: string;
  team_id: string;
  first_name: string;
  last_name: string | null;
  nickname: string | null;
  photo_path: string | null;
  position: Position | null;
  birth_date: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  hand: Hand | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

/** Jugador dentro de la plantilla de una temporada (con su dorsal de ese año) */
export type RosterPlayer = Player & { number: string };

export type PlayerInput = {
  firstName: string;
  lastName: string;
  nickname: string;
  photoPath: string | null;
  position: Position | null;
  birthDate: string | null; // ISO
  heightCm: number | null;
  weightKg: number | null;
  hand: Hand | null;
  notes: string;
  number: string;
};

const orNull = (v?: string | null) => (v && v.trim() ? v.trim() : null);

/** Orden por dorsal: 0, 00, 1, 2… 99 */
const BY_NUMBER = 'CAST(sp.number AS INTEGER), LENGTH(sp.number)';

/** Plantilla de una temporada, ordenada por dorsal */
export async function listRoster(db: SQLiteDatabase, seasonId: string) {
  return db.getAllAsync<RosterPlayer>(
    `SELECT p.*, sp.number FROM season_players sp
       JOIN players p ON p.id = sp.player_id
      WHERE sp.season_id = ? AND sp.active = 1
      ORDER BY ${BY_NUMBER}`,
    [seasonId],
  );
}

/**
 * Jugadores del equipo que NO están en la plantilla de esta temporada (dados de baja o de
 * temporadas anteriores), con el último dorsal que usaron.
 */
export async function listFormerPlayers(db: SQLiteDatabase, teamId: string, seasonId: string) {
  return db.getAllAsync<Player & { last_number: string | null }>(
    `SELECT p.*,
            (SELECT sp.number FROM season_players sp JOIN seasons s ON s.id = sp.season_id
              WHERE sp.player_id = p.id ORDER BY s.start_year DESC LIMIT 1) AS last_number
       FROM players p
      WHERE p.team_id = ?
        AND p.id NOT IN (SELECT player_id FROM season_players WHERE season_id = ? AND active = 1)
      ORDER BY p.first_name COLLATE NOCASE`,
    [teamId, seasonId],
  );
}

export async function getPlayer(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<Player>('SELECT * FROM players WHERE id = ?', [id]);
}

/** Dorsal del jugador en una temporada (null si no está en esa plantilla) */
export async function getPlayerNumber(db: SQLiteDatabase, playerId: string, seasonId: string) {
  const row = await db.getFirstAsync<{ number: string }>(
    'SELECT number FROM season_players WHERE player_id = ? AND season_id = ? AND active = 1',
    [playerId, seasonId],
  );
  return row?.number ?? null;
}

/** ¿Hay otro jugador con ese dorsal en la temporada? */
export async function isNumberTaken(
  db: SQLiteDatabase,
  seasonId: string,
  number: string,
  exceptPlayerId?: string,
) {
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM season_players WHERE season_id = ? AND number = ? AND player_id != ? AND active = 1',
    [seasonId, number.trim(), exceptPlayerId ?? ''],
  );
  return (row?.n ?? 0) > 0;
}

/** Crea el jugador en el equipo y lo añade a la plantilla de la temporada. Devuelve su id. */
export async function createPlayer(
  db: SQLiteDatabase,
  teamId: string,
  seasonId: string,
  input: PlayerInput,
) {
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO players (id, team_id, first_name, last_name, nickname, photo_path, position,
                            birth_date, height_cm, weight_kg, hand, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        teamId,
        input.firstName.trim(),
        orNull(input.lastName),
        orNull(input.nickname),
        input.photoPath,
        input.position,
        input.birthDate,
        input.heightCm,
        input.weightKg,
        input.hand,
        orNull(input.notes),
        now,
        now,
      ],
    );
    await db.runAsync('INSERT INTO season_players (season_id, player_id, number) VALUES (?, ?, ?)', [
      seasonId,
      id,
      input.number.trim(),
    ]);
  });
  return id;
}

/** Actualiza los datos del jugador y su dorsal en la temporada indicada. */
export async function updatePlayer(
  db: SQLiteDatabase,
  id: string,
  seasonId: string,
  input: PlayerInput,
) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE players SET first_name = ?, last_name = ?, nickname = ?, photo_path = ?, position = ?,
              birth_date = ?, height_cm = ?, weight_kg = ?, hand = ?, notes = ?, updated_at = ?
        WHERE id = ?`,
      [
        input.firstName.trim(),
        orNull(input.lastName),
        orNull(input.nickname),
        input.photoPath,
        input.position,
        input.birthDate,
        input.heightCm,
        input.weightKg,
        input.hand,
        orNull(input.notes),
        new Date().toISOString(),
        id,
      ],
    );
    await addToSeason(db, id, seasonId, input.number);
  });
}

/** Añade (o actualiza el dorsal de) un jugador en la plantilla de una temporada */
export async function addToSeason(db: SQLiteDatabase, playerId: string, seasonId: string, number: string) {
  await db.runAsync(
    `INSERT INTO season_players (season_id, player_id, number, active) VALUES (?, ?, ?, 1)
     ON CONFLICT(season_id, player_id) DO UPDATE SET number = excluded.number, active = 1`,
    [seasonId, playerId, number.trim()],
  );
}

/**
 * Da de baja al jugador en esta temporada. No se borra la fila (se marca inactiva): se conservan
 * su dorsal y su historial, y "Recuperar" lo devuelve tal cual.
 */
export async function removeFromSeason(db: SQLiteDatabase, playerId: string, seasonId: string) {
  await db.runAsync('UPDATE season_players SET active = 0 WHERE player_id = ? AND season_id = ?', [playerId, seasonId]);
}

/** Borra al jugador por completo (todas sus temporadas y estadísticas). Devuelve su foto. */
export async function deletePlayer(db: SQLiteDatabase, id: string) {
  const player = await getPlayer(db, id);
  await db.runAsync('DELETE FROM players WHERE id = ?', [id]);
  return player?.photo_path ?? null;
}

/** Temporadas en las que ha estado el jugador (para su ficha) */
export async function listPlayerSeasons(db: SQLiteDatabase, playerId: string) {
  return db.getAllAsync<{ season_id: string; name: string; number: string }>(
    `SELECT s.id AS season_id, s.name, sp.number FROM season_players sp
       JOIN seasons s ON s.id = sp.season_id
      WHERE sp.player_id = ?
      ORDER BY s.start_year DESC`,
    [playerId],
  );
}
