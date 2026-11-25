/**
 * Generador de jugadas para las pruebas (no es un archivo de pruebas: está fuera de __tests__).
 */
import type { GameEvent, EventType, Side } from '@/lib/stats/events';

let seq = 0;
export const resetSeq = () => {
  seq = 0;
};

type Opts = Partial<Omit<GameEvent, 'type'>>;

export function ev(type: EventType, opts: Opts = {}): GameEvent {
  seq += 1;
  return {
    id: `e${seq}`,
    seq,
    period: 1,
    clock_ms: 600_000,
    team: 'us',
    player_id: null,
    opp_number: null,
    made: null,
    x: null,
    y: null,
    extra: null,
    wall_time: new Date(2026, 10, 28, 18, 0, seq).toISOString(),
    ...opts,
    type,
  };
}

/** Tiro propio de un jugador */
export const shot = (playerId: string, type: 'fg2' | 'fg3' | 'ft', made: boolean, opts: Opts = {}) =>
  ev(type, { player_id: playerId, made: made ? 1 : 0, ...opts });

/** Tiro del rival (con dorsal opcional) */
export const oppShot = (type: 'fg2' | 'fg3' | 'ft', made: boolean, opts: Opts = {}) =>
  ev(type, { team: 'them', made: made ? 1 : 0, ...opts });

/** Estadística simple (rebote, asistencia…) */
export const stat = (type: EventType, team: Side, playerId: string | null = null, opts: Opts = {}) =>
  ev(type, { team, player_id: playerId, ...opts });

/** Cambio: quiénes están en pista desde ese momento */
export const lineup = (ids: string[], period: number, clockMs: number) =>
  ev('lineup', { period, clock_ms: clockMs, extra: JSON.stringify({ onCourt: ids }) });

export const periodStart = (period: number, clockMs = 600_000) => ev('period_start', { period, clock_ms: clockMs });
export const periodEnd = (period: number, clockMs = 0) => ev('period_end', { period, clock_ms: clockMs });

export const FIVE = ['a', 'b', 'c', 'd', 'e'];
export const CTX = { periods: 4, periodMinutes: 10, overtimeMinutes: 5 };
