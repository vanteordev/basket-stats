import type { SQLiteDatabase } from 'expo-sqlite';
import { computeMatch, type MatchContext, type MatchStats } from '@/lib/stats/engine';
import type { PlayedMatch } from '@/lib/stats/season';
import { listEvents } from './events';
import { getMatch, getMatchPlayers, matchStats, type Match } from './matches';

export const contextOf = (m: Match): MatchContext => ({
  periods: m.periods,
  periodMinutes: m.period_minutes,
  overtimeMinutes: m.overtime_minutes,
});

export type LoadedMatch = {
  match: Match;
  stats: MatchStats;
  squad: { player_id: string; number: string; is_starter: number }[];
};

/** Partido con sus estadísticas calculadas a partir de las jugadas */
export async function loadMatchStats(db: SQLiteDatabase, matchId: string): Promise<LoadedMatch | null> {
  const match = await getMatch(db, matchId);
  if (!match) return null;
  const [events, squad] = await Promise.all([listEvents(db, matchId), getMatchPlayers(db, matchId)]);
  return { match, stats: computeMatch(events, contextOf(match)), squad };
}

/** Partidos terminados de una temporada, ya calculados (para estadísticas de temporada y análisis) */
export async function loadPlayedMatches(db: SQLiteDatabase, seasonId: string): Promise<PlayedMatch[]> {
  const matches = await db.getAllAsync<Match>(
    "SELECT * FROM matches WHERE season_id = ? AND status = 'finalizado' ORDER BY date DESC, time DESC",
    [seasonId],
  );
  const result: PlayedMatch[] = [];
  for (const m of matches) {
    const [events, squad] = await Promise.all([listEvents(db, m.id), getMatchPlayers(db, m.id)]);
    result.push({
      id: m.id,
      date: m.date,
      opponent: m.opponent,
      isHome: m.is_home === 1,
      enabled: matchStats(m),
      opponentMode: m.opponent_mode,
      squad: squad.map((p) => p.player_id),
      stats: computeMatch(events, contextOf(m)),
    });
  }
  return result;
}

/** Partidos terminados de un jugador en todas las temporadas (para su historial) */
export async function loadPlayerMatches(db: SQLiteDatabase, playerId: string): Promise<(PlayedMatch & { seasonId: string })[]> {
  const matches = await db.getAllAsync<Match>(
    `SELECT m.* FROM matches m JOIN match_players mp ON mp.match_id = m.id
      WHERE mp.player_id = ? AND m.status = 'finalizado' ORDER BY m.date DESC`,
    [playerId],
  );
  const result: (PlayedMatch & { seasonId: string })[] = [];
  for (const m of matches) {
    const [events, squad] = await Promise.all([listEvents(db, m.id), getMatchPlayers(db, m.id)]);
    result.push({
      id: m.id,
      seasonId: m.season_id,
      date: m.date,
      opponent: m.opponent,
      isHome: m.is_home === 1,
      enabled: matchStats(m),
      opponentMode: m.opponent_mode,
      squad: squad.map((p) => p.player_id),
      stats: computeMatch(events, contextOf(m)),
    });
  }
  return result;
}
