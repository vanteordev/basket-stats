/**
 * Datos de ejemplo para las pruebas de base de datos y de pantallas: un equipo con su temporada,
 * 8 jugadores y un partido preparado.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { createMatch, type MatchInput } from '@/db/matches';
import { createPlayer, type PlayerInput } from '@/db/players';
import { createTeam, getCurrentSeason } from '@/db/teams';
import { TEMPLATE_KEYS } from '@/lib/stats/catalog';

export const playerInput = (firstName: string, number: string, extra: Partial<PlayerInput> = {}): PlayerInput => ({
  firstName,
  lastName: '',
  nickname: '',
  photoPath: null,
  position: null,
  birthDate: null,
  heightCm: null,
  weightKg: null,
  hand: null,
  notes: '',
  number,
  ...extra,
});

export const NAMES = ['Ana', 'Bea', 'Carla', 'Dani', 'Eva', 'Fran', 'Gema', 'Hugo'];

export async function seedTeam(db: SQLiteDatabase, name = 'CB Pruebas') {
  const teamId = await createTeam(db, {
    name,
    category: 'junior',
    color: '#1565C0',
    seasonName: '2026/27',
    seasonStartYear: 2026,
  });
  const season = (await getCurrentSeason(db, teamId))!;
  const players: string[] = [];
  for (let i = 0; i < NAMES.length; i++) {
    players.push(await createPlayer(db, teamId, season.id, playerInput(NAMES[i], String(i + 4))));
  }
  return { teamId, seasonId: season.id, players };
}

export const matchInput = (players: string[], extra: Partial<MatchInput> = {}): MatchInput => ({
  opponent: 'CB Rival',
  date: '2026-11-28',
  time: '18:30',
  isHome: true,
  matchType: 'liga',
  venue: '',
  opponentMode: 'equipo',
  statsTemplate: 'completo',
  statsConfig: TEMPLATE_KEYS.completo,
  periods: 4,
  periodMinutes: 10,
  overtimeMinutes: 5,
  players: players.map((id, i) => ({ playerId: id, number: String(i + 4), isStarter: i < 5 })),
  ...extra,
});

export async function seedMatch(db: SQLiteDatabase, extra: Partial<MatchInput> = {}) {
  const team = await seedTeam(db);
  const matchId = await createMatch(db, team.teamId, team.seasonId, matchInput(team.players, extra));
  return { ...team, matchId };
}
