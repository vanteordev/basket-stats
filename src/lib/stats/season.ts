/**
 * Estadísticas de temporada: suma partidos ya calculados con computeMatch.
 * Lógica pura → __tests__/season-test.ts.
 */
import type { OpponentMode, StatKey } from './catalog';
import { addBox, emptyBox, lineupKey, type Box, type LineupStats, type MatchStats, type ShotPoint } from './engine';
import type { Outcome } from '@/lib/matchRules';
import { matchOutcome } from '@/lib/matchRules';

/** Un partido terminado con sus estadísticas */
export type PlayedMatch = {
  id: string;
  date: string;
  opponent: string;
  isHome: boolean;
  enabled: readonly StatKey[];
  /** Cómo se registró al rival (por defecto, como equipo) */
  opponentMode?: OpponentMode;
  /** Ids convocados */
  squad: readonly string[];
  stats: MatchStats;
};

export const scoreOf = (m: PlayedMatch) => ({ us: m.stats.us.pts, them: m.stats.them.pts });
export const outcomeOf = (m: PlayedMatch): Outcome => matchOutcome(m.stats.us.pts, m.stats.them.pts)!;

/** ¿Jugó el jugador? Con cambios activados: si estuvo en pista o hizo algo. Sin cambios: si estaba convocado. */
export function played(m: PlayedMatch, playerId: string): boolean {
  if (!m.squad.includes(playerId)) return false;
  if (!m.enabled.includes('subs')) return true;
  const b = m.stats.players[playerId];
  if (!b) return false;
  return b.secs > 0 || Object.values(b).some((v) => v !== 0);
}

export type PlayerGame = { matchId: string; date: string; opponent: string; outcome: Outcome; box: Box };

export type PlayerSeason = {
  playerId: string;
  games: number;
  total: Box;
  log: PlayerGame[];
  shots: ShotPoint[];
};

/** Temporada de cada jugador: partidos jugados, totales y partido a partido (más reciente primero) */
export function aggregatePlayers(matches: readonly PlayedMatch[], playerIds: readonly string[]): Record<string, PlayerSeason> {
  const result: Record<string, PlayerSeason> = {};
  const ordered = [...matches].sort((a, b) => b.date.localeCompare(a.date));
  for (const id of playerIds) {
    const ps: PlayerSeason = { playerId: id, games: 0, total: emptyBox(), log: [], shots: [] };
    for (const m of ordered) {
      if (!played(m, id)) continue;
      const box = m.stats.players[id] ?? emptyBox();
      ps.games++;
      ps.total = addBox(ps.total, box);
      ps.log.push({ matchId: m.id, date: m.date, opponent: m.opponent, outcome: outcomeOf(m), box });
      ps.shots.push(...m.stats.shots.filter((s) => s.team === 'us' && s.playerId === id));
    }
    result[id] = ps;
  }
  return result;
}

export type TeamSeason = {
  games: number;
  wins: number;
  losses: number;
  draws: number;
  /** Racha actual: "V3" (3 victorias seguidas), "D1"… o null sin partidos */
  streak: string | null;
  us: Box;
  them: Box;
  shots: ShotPoint[];
};

/** Temporada del equipo */
export function aggregateTeam(matches: readonly PlayedMatch[]): TeamSeason {
  const t: TeamSeason = { games: 0, wins: 0, losses: 0, draws: 0, streak: null, us: emptyBox(), them: emptyBox(), shots: [] };
  for (const m of matches) {
    t.games++;
    const o = outcomeOf(m);
    if (o === 'victoria') t.wins++;
    else if (o === 'derrota') t.losses++;
    else t.draws++;
    t.us = addBox(t.us, m.stats.us);
    t.them = addBox(t.them, m.stats.them);
    t.shots.push(...m.stats.shots.filter((s) => s.team === 'us'));
  }
  t.streak = streakOf(matches);
  return t;
}

/** Racha actual a partir del partido más reciente */
export function streakOf(matches: readonly PlayedMatch[]): string | null {
  const ordered = [...matches].sort((a, b) => b.date.localeCompare(a.date));
  if (ordered.length === 0) return null;
  const first = outcomeOf(ordered[0]);
  let n = 0;
  for (const m of ordered) {
    if (outcomeOf(m) !== first) break;
    n++;
  }
  return `${first === 'victoria' ? 'V' : first === 'derrota' ? 'D' : 'E'}${n}`;
}

/** Quintetos de toda la temporada, ordenados por minutos juntos */
export function aggregateLineups(matches: readonly PlayedMatch[]): LineupStats[] {
  const map = new Map<string, LineupStats>();
  for (const m of matches) {
    for (const l of m.stats.lineups) {
      const key = lineupKey(l.ids);
      const acc = map.get(key) ?? { ids: l.ids, secs: 0, ptsFor: 0, ptsAgainst: 0 };
      acc.secs += l.secs;
      acc.ptsFor += l.ptsFor;
      acc.ptsAgainst += l.ptsAgainst;
      map.set(key, acc);
    }
  }
  return [...map.values()].sort((a, b) => b.secs - a.secs);
}

/** Modo del rival de la temporada: si en algún partido solo hubo marcador, no hay avanzadas defensivas */
export function seasonOpponentMode(matches: readonly PlayedMatch[]): OpponentMode {
  return matches.some((m) => m.opponentMode === 'marcador') ? 'marcador' : 'equipo';
}

/** Estadísticas activas en TODOS los partidos (lo que se puede promediar con seguridad) */
export function commonStats(matches: readonly PlayedMatch[]): StatKey[] {
  if (matches.length === 0) return [];
  return matches[0].enabled.filter((k) => matches.every((m) => m.enabled.includes(k)));
}
