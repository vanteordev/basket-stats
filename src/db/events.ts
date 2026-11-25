import type { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { periodLengthMs } from '@/lib/stats/engine';
import { eventPoints, type GameEvent, type EventType, type Side } from '@/lib/stats/events';
import type { ClockState } from '@/lib/stats/live';
import { nextSeq } from '@/lib/stats/live';
import { getMatch, getMatchPlayers, type Match } from './matches';

/** Jugadas de un partido en orden */
export async function listEvents(db: SQLiteDatabase, matchId: string) {
  return db.getAllAsync<GameEvent>('SELECT * FROM events WHERE match_id = ? ORDER BY seq', [matchId]);
}

export type NewEvent = {
  period: number;
  clockMs: number;
  team: Side;
  type: EventType;
  playerId?: string | null;
  oppNumber?: string | null;
  made?: boolean | null;
  x?: number | null;
  y?: number | null;
  extra?: unknown;
  /** Orden explícito (para insertar una jugada olvidada en su sitio); por defecto, al final */
  seq?: number;
};

/** Guarda una jugada y actualiza el marcador del partido. Devuelve la jugada guardada. */
export async function addEvent(db: SQLiteDatabase, matchId: string, e: NewEvent): Promise<GameEvent> {
  let seq = e.seq;
  if (seq == null) {
    const row = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(seq) AS m FROM events WHERE match_id = ?', [matchId]);
    seq = nextSeq(row?.m != null ? [{ seq: row.m }] : []);
  }
  const ev: GameEvent = {
    id: Crypto.randomUUID(),
    seq,
    period: e.period,
    clock_ms: Math.round(e.clockMs),
    team: e.team,
    player_id: e.playerId ?? null,
    opp_number: e.oppNumber ?? null,
    type: e.type,
    made: e.made == null ? null : e.made ? 1 : 0,
    x: e.x ?? null,
    y: e.y ?? null,
    extra: e.extra == null ? null : JSON.stringify(e.extra),
    wall_time: new Date().toISOString(),
  };
  await db.runAsync(
    `INSERT INTO events (id, match_id, seq, period, clock_ms, team, player_id, opp_number, type, made, x, y, extra, wall_time)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [ev.id, matchId, ev.seq, ev.period, ev.clock_ms, ev.team, ev.player_id, ev.opp_number, ev.type, ev.made, ev.x, ev.y, ev.extra, ev.wall_time],
  );
  if (eventPoints(ev) > 0) await recomputeScore(db, matchId);
  return ev;
}

export type EventChanges = Partial<Pick<GameEvent, 'team' | 'player_id' | 'opp_number' | 'type' | 'made' | 'period' | 'clock_ms' | 'seq'>>;

/** Corrige una jugada (repaso) y recalcula el marcador */
export async function updateEvent(db: SQLiteDatabase, matchId: string, id: string, changes: EventChanges) {
  const current = await db.getFirstAsync<GameEvent>('SELECT * FROM events WHERE id = ?', [id]);
  if (!current) return;
  const next = { ...current, ...changes };
  await db.runAsync(
    'UPDATE events SET team = ?, player_id = ?, opp_number = ?, type = ?, made = ?, period = ?, clock_ms = ?, seq = ? WHERE id = ?',
    [next.team, next.player_id, next.opp_number, next.type, next.made, next.period, next.clock_ms, next.seq, id],
  );
  await recomputeScore(db, matchId);
}

/** Borra una jugada (deshacer / repaso) y recalcula el marcador */
export async function deleteEvent(db: SQLiteDatabase, matchId: string, id: string) {
  await db.runAsync('DELETE FROM events WHERE id = ?', [id]);
  await recomputeScore(db, matchId);
}

/** Recalcula el marcador guardado en el partido a partir de las jugadas */
export async function recomputeScore(db: SQLiteDatabase, matchId: string) {
  const row = await db.getFirstAsync<{ us: number | null; them: number | null }>(
    `SELECT
       SUM(CASE WHEN team = 'us' AND made = 1 THEN CASE type WHEN 'fg2' THEN 2 WHEN 'fg3' THEN 3 WHEN 'ft' THEN 1 ELSE 0 END ELSE 0 END) AS us,
       SUM(CASE WHEN team = 'them' AND made = 1 THEN CASE type WHEN 'fg2' THEN 2 WHEN 'fg3' THEN 3 WHEN 'ft' THEN 1 ELSE 0 END ELSE 0 END) AS them
     FROM events WHERE match_id = ?`,
    [matchId],
  );
  await db.runAsync('UPDATE matches SET our_score = ?, their_score = ?, updated_at = ? WHERE id = ?', [
    row?.us ?? 0,
    row?.them ?? 0,
    new Date().toISOString(),
    matchId,
  ]);
}

/** Reloj guardado del partido */
export function clockOf(m: Match): ClockState {
  return {
    period: m.current_period,
    remainingMs: m.clock_remaining_ms ?? periodLengthMs(m.current_period, { periods: m.periods, periodMinutes: m.period_minutes, overtimeMinutes: m.overtime_minutes }),
    startedAt: m.clock_started_at,
  };
}

export async function saveClock(db: SQLiteDatabase, matchId: string, clock: ClockState) {
  await db.runAsync('UPDATE matches SET current_period = ?, clock_remaining_ms = ?, clock_started_at = ? WHERE id = ?', [
    clock.period,
    Math.round(clock.remainingMs),
    clock.startedAt,
    matchId,
  ]);
}

/**
 * Empieza el partido: pasa a "en juego", pone el reloj al principio del 1er periodo y guarda el
 * quinteto inicial (si se registran cambios). Si ya estaba en juego no hace nada (reanudar).
 */
export async function startMatch(db: SQLiteDatabase, matchId: string) {
  const m = await getMatch(db, matchId);
  if (!m || m.status !== 'pendiente') return;
  const full = periodLengthMs(1, { periods: m.periods, periodMinutes: m.period_minutes, overtimeMinutes: m.overtime_minutes });
  const starters = (await getMatchPlayers(db, matchId)).filter((p) => p.is_starter).map((p) => p.player_id);
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM events WHERE match_id = ?", [matchId]);
    await db.runAsync(
      "UPDATE matches SET status = 'en_juego', current_period = 1, clock_remaining_ms = ?, clock_started_at = NULL, our_score = 0, their_score = 0, updated_at = ? WHERE id = ?",
      [full, new Date().toISOString(), matchId],
    );
    await addEvent(db, matchId, { period: 1, clockMs: full, team: 'us', type: 'period_start' });
    if (starters.length > 0) {
      await addEvent(db, matchId, { period: 1, clockMs: full, team: 'us', type: 'lineup', extra: { onCourt: starters } });
    }
  });
}

/** Cierra el periodo actual (el reloj queda parado) */
export async function endPeriod(db: SQLiteDatabase, matchId: string, period: number, clockMs: number) {
  await addEvent(db, matchId, { period, clockMs, team: 'us', type: 'period_end' });
  await db.runAsync('UPDATE matches SET clock_started_at = NULL, clock_remaining_ms = ? WHERE id = ?', [Math.round(clockMs), matchId]);
}

/** Pasa al periodo siguiente (o a la prórroga) con el reloj completo y parado */
export async function startNextPeriod(db: SQLiteDatabase, m: Match) {
  const period = m.current_period + 1;
  const full = periodLengthMs(period, { periods: m.periods, periodMinutes: m.period_minutes, overtimeMinutes: m.overtime_minutes });
  await saveClock(db, m.id, { period, remainingMs: full, startedAt: null });
  await addEvent(db, m.id, { period, clockMs: full, team: 'us', type: 'period_start' });
}

/** Termina el partido */
export async function finishMatch(db: SQLiteDatabase, matchId: string) {
  await recomputeScore(db, matchId);
  await db.runAsync("UPDATE matches SET status = 'finalizado', clock_started_at = NULL, finished_at = ?, updated_at = ? WHERE id = ?", [
    new Date().toISOString(),
    new Date().toISOString(),
    matchId,
  ]);
}

/** Reabre un partido terminado para seguir corrigiéndolo en directo */
export async function reopenMatch(db: SQLiteDatabase, matchId: string) {
  await db.runAsync("UPDATE matches SET status = 'en_juego', finished_at = NULL WHERE id = ?", [matchId]);
}

/** Guarda la sincronización del vídeo (v2) */
export async function saveVideo(db: SQLiteDatabase, matchId: string, url: string | null, offsetMs: number | null) {
  await db.runAsync('UPDATE matches SET video_url = ?, video_offset_ms = ? WHERE id = ?', [url, offsetMs, matchId]);
}
