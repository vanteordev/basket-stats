/**
 * Pruebas de la base de datos con SQLite real (sql.js): migraciones, equipos, jugadores,
 * temporadas, partidos, jugadas, borrados en cascada y entrenamientos.
 */
import { createRawTestDb, createTestDb, type TestDb } from '../test-utils/sqlite';
import { matchInput, playerInput, seedMatch, seedTeam } from '../test-utils/fixtures';
import { migrateDbIfNeeded } from '@/db/database';
import {
  createSeason,
  deleteAllData,
  deleteSeason,
  deleteTeam,
  getSetting,
  listSeasons,
  listTeams,
  setSetting,
  updateTeam,
} from '@/db/teams';
import {
  addToSeason,
  createPlayer,
  deletePlayer,
  getPlayerNumber,
  isNumberTaken,
  listFormerPlayers,
  listPlayerSeasons,
  listRoster,
  removeFromSeason,
  updatePlayer,
} from '@/db/players';
import { createMatch, deleteMatch, getMatch, getMatchPlayers, getMatchSquad, getNextMatch, listMatches, matchStats, updateMatch } from '@/db/matches';
import {
  addEvent,
  clockOf,
  deleteEvent,
  endPeriod,
  finishMatch,
  listEvents,
  reopenMatch,
  saveClock,
  saveVideo,
  startMatch,
  startNextPeriod,
  updateEvent,
} from '@/db/events';
import { loadMatchStats, loadPlayedMatches, loadPlayerMatches } from '@/db/stats';
import { createTraining, deleteTraining, getTraining, listTrainings, trainingPlan } from '@/db/trainings';
import { TEMPLATE_KEYS } from '@/lib/stats/catalog';

let db: TestDb;
beforeEach(async () => {
  db = await createTestDb();
});

describe('migraciones', () => {
  it('una BD nueva queda en la versión 3 con todas las tablas', async () => {
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(3);
    const tables = (await db.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table'")).map((t) => t.name);
    expect(tables).toEqual(expect.arrayContaining(['teams', 'seasons', 'settings', 'players', 'season_players', 'matches', 'match_players', 'events', 'trainings']));
  });

  it('volver a abrir la app no rompe nada (migración idempotente)', async () => {
    await seedTeam(db);
    await migrateDbIfNeeded(db);
    expect(db.count('teams')).toBe(1);
  });

  it('un usuario con datos de la versión 1 los conserva al actualizar', async () => {
    const old = await createRawTestDb();
    await old.execAsync(`
      CREATE TABLE teams (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL, category_other TEXT,
        gender TEXT, club TEXT, competition TEXT, coach TEXT, assistants TEXT, color TEXT NOT NULL, logo_path TEXT,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE seasons (id TEXT PRIMARY KEY NOT NULL, team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        name TEXT NOT NULL, start_year INTEGER NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT);
      INSERT INTO teams VALUES ('t1','Viejo CB','cadete',NULL,NULL,NULL,NULL,NULL,NULL,'#D32F2F',NULL,'2026-01-01','2026-01-01');
      INSERT INTO seasons VALUES ('s1','t1','2025/26',2025,'2026-01-01');
      PRAGMA user_version = 1;
    `);
    await migrateDbIfNeeded(old);
    expect((await listTeams(old))[0]).toMatchObject({ name: 'Viejo CB', season_name: '2025/26' });
    const v = await old.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(3);
    // Las tablas nuevas funcionan con el equipo antiguo
    await createPlayer(old, 't1', 's1', playerInput('Nuevo', '9'));
    expect(old.count('players')).toBe(1);
  });
});

describe('equipos y ajustes', () => {
  it('crear, editar y ajustes clave/valor', async () => {
    const { teamId } = await seedTeam(db);
    await updateTeam(db, teamId, { name: 'CB Editado', category: 'otra', categoryOther: 'Sub-22', color: '#000000' });
    expect((await listTeams(db))[0]).toMatchObject({ name: 'CB Editado', category: 'otra', category_other: 'Sub-22' });
    expect(await getSetting(db, 'last_team_id')).toBe(teamId);
    await setSetting(db, 'x', '1');
    await setSetting(db, 'x', '2');
    expect(await getSetting(db, 'x')).toBe('2');
  });

  it('borrar un equipo borra TODO lo que cuelga de él y devuelve las imágenes', async () => {
    const { teamId, seasonId, players, matchId } = await seedMatch(db);
    await db.runAsync("UPDATE teams SET logo_path = 'file:///logo.jpg' WHERE id = ?", [teamId]);
    await db.runAsync("UPDATE players SET photo_path = 'file:///p.jpg' WHERE id = ?", [players[0]]);
    await startMatch(db, matchId);
    await addEvent(db, matchId, { period: 1, clockMs: 500_000, team: 'us', type: 'fg2', playerId: players[0], made: true });
    await createTraining(db, teamId, { date: '2026-11-30', attendance: 8, durationMin: 60, plan: [], notes: '' });
    void seasonId;

    const images = await deleteTeam(db, teamId);
    expect(images.sort()).toEqual(['file:///logo.jpg', 'file:///p.jpg']);
    for (const t of ['teams', 'seasons', 'players', 'season_players', 'matches', 'match_players', 'events', 'trainings']) {
      expect(db.count(t)).toBe(0);
    }
    expect(await getSetting(db, 'last_team_id')).toBeNull();
  });

  it('borrar todos los datos', async () => {
    await seedMatch(db);
    await deleteAllData(db);
    expect(db.count('teams')).toBe(0);
    expect(db.count('settings')).toBe(0);
    expect(db.count('players')).toBe(0);
  });
});

describe('jugadores y plantillas por temporada', () => {
  it('plantilla ordenada por dorsal (0, 00, 1… 99)', async () => {
    const { teamId, seasonId } = await seedTeam(db);
    await createPlayer(db, teamId, seasonId, playerInput('Cero', '0'));
    await createPlayer(db, teamId, seasonId, playerInput('DobleCero', '00'));
    await createPlayer(db, teamId, seasonId, playerInput('Noventa', '99'));
    const numbers = (await listRoster(db, seasonId)).map((p) => p.number);
    expect(numbers).toEqual(['0', '00', '4', '5', '6', '7', '8', '9', '10', '11', '99']);
  });

  it('dorsal ocupado en la temporada (sin contar al propio jugador)', async () => {
    const { seasonId, players } = await seedTeam(db);
    expect(await isNumberTaken(db, seasonId, '4')).toBe(true);
    expect(await isNumberTaken(db, seasonId, '4', players[0])).toBe(false);
    expect(await isNumberTaken(db, seasonId, '50')).toBe(false);
  });

  it('editar jugador y cambiar dorsal', async () => {
    const { seasonId, players } = await seedTeam(db);
    await updatePlayer(db, players[0], seasonId, playerInput('Ana', '23', { lastName: 'López', heightCm: 175 }));
    expect(await getPlayerNumber(db, players[0], seasonId)).toBe('23');
    const ana = (await listRoster(db, seasonId)).find((p) => p.id === players[0]);
    expect(ana).toMatchObject({ last_name: 'López', height_cm: 175 });
  });

  it('dar de baja, aparece en "otros jugadores" con su último dorsal, y recuperarlo', async () => {
    const { teamId, seasonId, players } = await seedTeam(db);
    await removeFromSeason(db, players[0], seasonId);
    expect((await listRoster(db, seasonId)).length).toBe(7);
    const former = await listFormerPlayers(db, teamId, seasonId);
    expect(former).toHaveLength(1);
    expect(former[0]).toMatchObject({ first_name: 'Ana', last_number: '4' });
    expect(await getPlayerNumber(db, players[0], seasonId)).toBeNull(); // la ficha dice "no está en la plantilla"
    expect(await isNumberTaken(db, seasonId, '4')).toBe(false); // su dorsal queda libre
    expect((await listSeasons(db, teamId))[0].players).toBe(7);
    await addToSeason(db, players[0], seasonId, '4');
    expect((await listRoster(db, seasonId)).length).toBe(8);
    expect(await getPlayerNumber(db, players[0], seasonId)).toBe('4');
  });

  it('borrar jugador: desaparece de plantillas y convocatorias; sus jugadas quedan sin jugador', async () => {
    const { players, matchId, seasonId } = await seedMatch(db);
    await startMatch(db, matchId);
    await addEvent(db, matchId, { period: 1, clockMs: 1, team: 'us', type: 'fg2', playerId: players[0], made: true });
    await deletePlayer(db, players[0]);
    expect((await listRoster(db, seasonId)).length).toBe(7);
    expect((await getMatchPlayers(db, matchId)).length).toBe(7);
    const shot = (await listEvents(db, matchId)).find((e) => e.type === 'fg2');
    expect(shot?.player_id).toBeNull();
  });
});

describe('temporadas', () => {
  it('nueva temporada copiando a los que siguen; historial del jugador', async () => {
    const { teamId, seasonId, players } = await seedTeam(db);
    const s2 = await createSeason(db, teamId, { name: '2027/28', startYear: 2027 }, [
      { playerId: players[0], number: '4' },
      { playerId: players[1], number: '15' },
    ]);
    const list = await listSeasons(db, teamId);
    expect(list.map((s) => [s.name, s.players])).toEqual([
      ['2027/28', 2],
      ['2026/27', 8],
    ]);
    expect((await listPlayerSeasons(db, players[1])).map((s) => [s.name, s.number])).toEqual([
      ['2027/28', '15'],
      ['2026/27', '5'],
    ]);
    // Los que no siguen están en "otros jugadores" de la temporada nueva
    expect((await listFormerPlayers(db, teamId, s2)).length).toBe(6);
    await deleteSeason(db, seasonId);
    expect((await listSeasons(db, teamId)).length).toBe(1);
    expect(db.count('players')).toBe(8); // los jugadores siguen en el equipo
  });
});

describe('partidos y jugadas', () => {
  it('preparar: guarda convocatoria, titulares y estadísticas activas; editar las sustituye', async () => {
    const { matchId, players } = await seedMatch(db, { statsTemplate: 'basico', statsConfig: TEMPLATE_KEYS.basico });
    const m = (await getMatch(db, matchId))!;
    expect(m.status).toBe('pendiente');
    expect(matchStats(m)).toEqual(TEMPLATE_KEYS.basico);
    expect((await getMatchPlayers(db, matchId)).filter((p) => p.is_starter)).toHaveLength(5);
    await updateMatch(db, matchId, matchInput(players.slice(0, 6), { opponent: 'Otro rival' }));
    expect((await getMatch(db, matchId))!.opponent).toBe('Otro rival');
    expect((await getMatchSquad(db, matchId)).map((p) => p.first_name)).toEqual(['Ana', 'Bea', 'Carla', 'Dani', 'Eva', 'Fran']);
  });

  it('empezar: en juego, reloj completo, inicio de periodo y quinteto inicial', async () => {
    const { matchId, players } = await seedMatch(db);
    await startMatch(db, matchId);
    const m = (await getMatch(db, matchId))!;
    expect(m.status).toBe('en_juego');
    expect(clockOf(m)).toEqual({ period: 1, remainingMs: 600_000, startedAt: null });
    const evs = await listEvents(db, matchId);
    expect(evs.map((e) => e.type)).toEqual(['period_start', 'lineup']);
    expect([...JSON.parse(evs[1].extra!).onCourt].sort()).toEqual(players.slice(0, 5).sort());
    // Empezar otra vez (reanudar) no duplica nada
    await startMatch(db, matchId);
    expect((await listEvents(db, matchId)).length).toBe(2);
  });

  it('jugadas: el marcador guardado se recalcula al añadir, corregir y borrar', async () => {
    const { matchId, players } = await seedMatch(db);
    await startMatch(db, matchId);
    const a = await addEvent(db, matchId, { period: 1, clockMs: 590_000, team: 'us', type: 'fg3', playerId: players[0], made: true });
    await addEvent(db, matchId, { period: 1, clockMs: 580_000, team: 'them', type: 'fg2', made: true });
    expect(await getMatch(db, matchId)).toMatchObject({ our_score: 3, their_score: 2 });
    await updateEvent(db, matchId, a.id, { type: 'fg2' });
    expect((await getMatch(db, matchId))!.our_score).toBe(2);
    await deleteEvent(db, matchId, a.id);
    expect((await getMatch(db, matchId))!.our_score).toBe(0);
  });

  it('las jugadas guardan la hora real (para el vídeo) y el orden', async () => {
    const { matchId, players } = await seedMatch(db);
    await startMatch(db, matchId);
    const e = await addEvent(db, matchId, { period: 1, clockMs: 1, team: 'us', type: 'ast', playerId: players[1] });
    expect(new Date(e.wall_time).getTime()).toBeGreaterThan(Date.UTC(2026, 0, 1));
    expect(e.seq).toBe(3);
    const inserted = await addEvent(db, matchId, { period: 1, clockMs: 2, team: 'us', type: 'stl', playerId: players[1], seq: 2.5 });
    expect((await listEvents(db, matchId)).map((x) => x.id).slice(-2)).toEqual([inserted.id, e.id]);
  });

  it('reloj, periodos y fin del partido', async () => {
    const { matchId } = await seedMatch(db);
    await startMatch(db, matchId);
    await saveClock(db, matchId, { period: 1, remainingMs: 123_456, startedAt: '2026-11-28T18:00:00.000Z' });
    expect(clockOf((await getMatch(db, matchId))!)).toEqual({ period: 1, remainingMs: 123_456, startedAt: '2026-11-28T18:00:00.000Z' });
    await endPeriod(db, matchId, 1, 0);
    let m = (await getMatch(db, matchId))!;
    expect(m.clock_started_at).toBeNull();
    await startNextPeriod(db, m);
    m = (await getMatch(db, matchId))!;
    expect(clockOf(m)).toEqual({ period: 2, remainingMs: 600_000, startedAt: null });
    await startNextPeriod(db, { ...m, current_period: 4 });
    expect(clockOf((await getMatch(db, matchId))!).remainingMs).toBe(300_000); // prórroga de 5 min
    await finishMatch(db, matchId);
    m = (await getMatch(db, matchId))!;
    expect(m.status).toBe('finalizado');
    expect(m.finished_at).not.toBeNull();
    await reopenMatch(db, matchId);
    expect((await getMatch(db, matchId))!.status).toBe('en_juego');
  });

  it('partido completo de principio a fin → estadísticas de partido, temporada y jugador', async () => {
    const { matchId, players, seasonId } = await seedMatch(db);
    await startMatch(db, matchId);
    const add = (e: Parameters<typeof addEvent>[2]) => addEvent(db, matchId, e);
    await add({ period: 1, clockMs: 550_000, team: 'us', type: 'fg3', playerId: players[0], made: true });
    await add({ period: 1, clockMs: 540_000, team: 'us', type: 'ast', playerId: players[1] });
    await add({ period: 1, clockMs: 500_000, team: 'them', type: 'fg2', made: true });
    await add({ period: 1, clockMs: 300_000, team: 'us', type: 'lineup', extra: { onCourt: [players[5], ...players.slice(1, 5)] } });
    await add({ period: 1, clockMs: 200_000, team: 'us', type: 'fg2', playerId: players[5], made: true });
    await endPeriod(db, matchId, 1, 0);
    await finishMatch(db, matchId);

    const loaded = (await loadMatchStats(db, matchId))!;
    expect(loaded.stats.us.pts).toBe(5);
    expect(loaded.stats.them.pts).toBe(2);
    expect(loaded.stats.players[players[0]]).toMatchObject({ pts: 3, secs: 300, pm: 1 });
    expect(loaded.stats.players[players[5]]).toMatchObject({ pts: 2, secs: 300, pm: 2 });
    expect(loaded.stats.players[players[1]]).toMatchObject({ ast: 1, secs: 600, pm: 3 });

    const season = await loadPlayedMatches(db, seasonId);
    expect(season).toHaveLength(1);
    expect(season[0].opponentMode).toBe('equipo');
    const career = await loadPlayerMatches(db, players[0]);
    expect(career[0]).toMatchObject({ seasonId, opponent: 'CB Rival' });
  });

  it('listas: pendientes primero; próximo partido; borrar partido borra sus jugadas', async () => {
    const { teamId, seasonId, players, matchId } = await seedMatch(db);
    const later = await createMatch(db, teamId, seasonId, matchInput(players, { date: '2026-12-10', opponent: 'Diciembre' }));
    const done = await createMatch(db, teamId, seasonId, matchInput(players, { date: '2026-10-01', opponent: 'Octubre' }));
    await startMatch(db, done);
    await finishMatch(db, done);
    expect((await listMatches(db, seasonId)).map((m) => m.opponent)).toEqual(['CB Rival', 'Diciembre', 'Octubre']);
    expect((await getNextMatch(db, seasonId))!.id).toBe(matchId);
    void later;
    await startMatch(db, matchId);
    await deleteMatch(db, matchId);
    expect((await listEvents(db, matchId)).length).toBe(0);
  });

  it('vídeo: enlace y sincronización', async () => {
    const { matchId } = await seedMatch(db);
    await saveVideo(db, matchId, 'https://youtu.be/dQw4w9WgXcQ', -1_000);
    expect(await getMatch(db, matchId)).toMatchObject({ video_url: 'https://youtu.be/dQw4w9WgXcQ', video_offset_ms: -1000 });
  });
});

describe('entrenamientos', () => {
  it('crear, listar (más reciente primero), leer el plan y borrar', async () => {
    const { teamId } = await seedTeam(db);
    await createTraining(db, teamId, { date: '2026-11-20', attendance: 8, durationMin: 60, plan: [{ drillId: 'tl-rutina', minutes: 8 }], notes: '' });
    const id = await createTraining(db, teamId, { date: '2026-11-27', attendance: 10, durationMin: 90, plan: [], notes: ' Notas ' });
    expect((await listTrainings(db, teamId)).map((t) => t.date)).toEqual(['2026-11-27', '2026-11-20']);
    const t = (await getTraining(db, id))!;
    expect(t.notes).toBe('Notas');
    expect(trainingPlan((await listTrainings(db, teamId))[1])).toEqual([{ drillId: 'tl-rutina', minutes: 8 }]);
    expect(trainingPlan({ drills: 'roto' })).toEqual([]);
    await deleteTraining(db, id);
    expect((await listTrainings(db, teamId)).length).toBe(1);
  });
});
