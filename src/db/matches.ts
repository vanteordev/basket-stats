import type { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { resolveStats, type StatKey } from '@/lib/stats/catalog';

export const MATCH_TYPES = [
  { value: 'liga', label: 'Liga' },
  { value: 'copa', label: 'Copa' },
  { value: 'playoff', label: 'Playoff' },
  { value: 'torneo', label: 'Torneo' },
  { value: 'amistoso', label: 'Amistoso' },
] as const;
export type MatchType = (typeof MATCH_TYPES)[number]['value'];

/** Cómo se registra al rival (PROYECTO.md §2.1) */
export const OPPONENT_MODES = [
  {
    value: 'jugadores',
    label: 'Jugador a jugador',
    description: 'Lo más completo: estadística de cada jugador rival por dorsal.',
  },
  {
    value: 'equipo',
    label: 'Solo como equipo',
    description: 'Tiros, rebotes y pérdidas del rival en conjunto. Permite estadísticas defensivas.',
  },
  {
    value: 'marcador',
    label: 'Solo marcador',
    description: 'Lo más rápido: solo los puntos del rival (parciales, rachas, +/-).',
  },
] as const;
export type OpponentMode = (typeof OPPONENT_MODES)[number]['value'];

/** Plantillas de estadísticas (la lista detallada se definirá más adelante) */
export const STATS_TEMPLATES = [
  { value: 'basico', label: 'Básico', description: 'Puntos, tiros, rebotes, asistencias y faltas.' },
  { value: 'completo', label: 'Completo', description: 'Todo: pérdidas, recuperaciones, tapones, mapa de tiro…' },
  { value: 'personalizado', label: 'A la carta', description: 'Elige qué estadísticas registrar.' },
] as const;
export type StatsTemplate = (typeof STATS_TEMPLATES)[number]['value'];

export type MatchStatus = 'pendiente' | 'en_juego' | 'finalizado';

export type Match = {
  id: string;
  team_id: string;
  season_id: string;
  opponent: string;
  date: string;
  time: string | null;
  is_home: number;
  match_type: MatchType;
  venue: string | null;
  status: MatchStatus;
  opponent_mode: OpponentMode;
  stats_template: StatsTemplate;
  periods: number;
  period_minutes: number;
  overtime_minutes: number;
  our_score: number | null;
  their_score: number | null;
  /** JSON con las estadísticas activas (usar matchStats()) */
  stats_config: string | null;
  current_period: number;
  clock_remaining_ms: number | null;
  clock_started_at: string | null;
  finished_at: string | null;
  video_url: string | null;
  video_offset_ms: number | null;
  created_at: string;
  updated_at: string;
};

/** Estadísticas activas de un partido (las guardadas o, si no hay, las de su plantilla) */
export function matchStats(m: Pick<Match, 'stats_config' | 'stats_template'>): StatKey[] {
  if (m.stats_config) {
    try {
      return resolveStats('personalizado', JSON.parse(m.stats_config) as StatKey[]);
    } catch {
      // cae a la plantilla
    }
  }
  return resolveStats(m.stats_template);
}

export type MatchInput = {
  opponent: string;
  date: string;
  time: string | null;
  isHome: boolean;
  matchType: MatchType;
  venue: string;
  opponentMode: OpponentMode;
  statsTemplate: StatsTemplate;
  periods: number;
  periodMinutes: number;
  overtimeMinutes: number;
  /** Estadísticas activas (ya resueltas según la plantilla) */
  statsConfig: StatKey[];
  /** Convocados con su dorsal y si son titulares */
  players: { playerId: string; number: string; isStarter: boolean }[];
};

export const matchTypeLabel = (t: MatchType) => MATCH_TYPES.find((x) => x.value === t)?.label ?? t;

const orNull = (v?: string | null) => (v && v.trim() ? v.trim() : null);

async function writePlayers(db: SQLiteDatabase, matchId: string, players: MatchInput['players']) {
  await db.runAsync('DELETE FROM match_players WHERE match_id = ?', [matchId]);
  for (const p of players) {
    await db.runAsync(
      'INSERT INTO match_players (match_id, player_id, number, is_starter) VALUES (?, ?, ?, ?)',
      [matchId, p.playerId, p.number, p.isStarter ? 1 : 0],
    );
  }
}

/** Crea un partido pendiente (preparado pero sin jugar). Devuelve su id. */
export async function createMatch(db: SQLiteDatabase, teamId: string, seasonId: string, input: MatchInput) {
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO matches (id, team_id, season_id, opponent, date, time, is_home, match_type, venue,
                            status, opponent_mode, stats_template, periods, period_minutes,
                            overtime_minutes, stats_config, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        teamId,
        seasonId,
        input.opponent.trim(),
        input.date,
        input.time,
        input.isHome ? 1 : 0,
        input.matchType,
        orNull(input.venue),
        input.opponentMode,
        input.statsTemplate,
        input.periods,
        input.periodMinutes,
        input.overtimeMinutes,
        JSON.stringify(input.statsConfig),
        now,
        now,
      ],
    );
    await writePlayers(db, id, input.players);
  });
  return id;
}

export async function updateMatch(db: SQLiteDatabase, id: string, input: MatchInput) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE matches SET opponent = ?, date = ?, time = ?, is_home = ?, match_type = ?, venue = ?,
              opponent_mode = ?, stats_template = ?, periods = ?, period_minutes = ?,
              overtime_minutes = ?, stats_config = ?, updated_at = ?
        WHERE id = ?`,
      [
        input.opponent.trim(),
        input.date,
        input.time,
        input.isHome ? 1 : 0,
        input.matchType,
        orNull(input.venue),
        input.opponentMode,
        input.statsTemplate,
        input.periods,
        input.periodMinutes,
        input.overtimeMinutes,
        JSON.stringify(input.statsConfig),
        new Date().toISOString(),
        id,
      ],
    );
    await writePlayers(db, id, input.players);
  });
}

export async function getMatch(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<Match>('SELECT * FROM matches WHERE id = ?', [id]);
}

export async function getMatchPlayers(db: SQLiteDatabase, matchId: string) {
  return db.getAllAsync<{ player_id: string; number: string; is_starter: number }>(
    'SELECT player_id, number, is_starter FROM match_players WHERE match_id = ? ORDER BY CAST(number AS INTEGER), LENGTH(number)',
    [matchId],
  );
}

/** Partidos de una temporada: primero los pendientes (el más próximo arriba), luego los jugados */
export async function listMatches(db: SQLiteDatabase, seasonId: string) {
  return db.getAllAsync<Match>(
    `SELECT * FROM matches WHERE season_id = ?
      ORDER BY CASE status WHEN 'finalizado' THEN 1 ELSE 0 END,
               CASE status WHEN 'finalizado' THEN '' ELSE date END ASC,
               date DESC, time DESC`,
    [seasonId],
  );
}

/** Próximo partido pendiente de la temporada (para Inicio) */
export async function getNextMatch(db: SQLiteDatabase, seasonId: string) {
  return db.getFirstAsync<Match>(
    `SELECT * FROM matches WHERE season_id = ? AND status != 'finalizado'
      ORDER BY date ASC, time ASC LIMIT 1`,
    [seasonId],
  );
}

/** Último partido terminado de la temporada (para Inicio) */
export async function getLastPlayedMatch(db: SQLiteDatabase, seasonId: string) {
  return db.getFirstAsync<Match>(
    `SELECT * FROM matches WHERE season_id = ? AND status = 'finalizado'
      ORDER BY date DESC, time DESC LIMIT 1`,
    [seasonId],
  );
}

export async function deleteMatch(db: SQLiteDatabase, id: string) {
  await db.runAsync('DELETE FROM matches WHERE id = ?', [id]);
}

export type SquadPlayer = {
  player_id: string;
  number: string;
  is_starter: number;
  first_name: string;
  last_name: string | null;
  nickname: string | null;
  photo_path: string | null;
};

/** Convocatoria del partido con los datos de cada jugador, ordenada por dorsal */
export async function getMatchSquad(db: SQLiteDatabase, matchId: string) {
  return db.getAllAsync<SquadPlayer>(
    `SELECT mp.player_id, mp.number, mp.is_starter, p.first_name, p.last_name, p.nickname, p.photo_path
       FROM match_players mp JOIN players p ON p.id = mp.player_id
      WHERE mp.match_id = ?
      ORDER BY CAST(mp.number AS INTEGER), LENGTH(mp.number)`,
    [matchId],
  );
}
