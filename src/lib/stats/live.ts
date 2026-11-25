/**
 * Estado del partido en directo derivado de las jugadas guardadas + el reloj.
 * Toda la lógica de la pantalla de directo que no es dibujar vive aquí → __tests__/live-test.ts.
 *
 * El reloj se guarda en el partido como:
 *  - clock_remaining_ms: tiempo que quedaba la última vez que se paró/arrancó
 *  - clock_started_at: hora real (ISO) en que se arrancó; null si está parado
 * Así, si la app se cierra con el reloj en marcha, al volver se recalcula el tiempo correcto.
 */
import { periodLengthMs, type MatchContext } from './engine';
import { eventPoints, foulKind, isBenchFoul, lineupOf, type GameEvent, type Side } from './events';

/** Faltas personales con las que un jugador queda eliminado */
export const FOUL_OUT = 5;
/** A partir de esta falta de equipo en el periodo, el rival tira libres (bonus) */
export const BONUS_FOULS = 4;

export type ClockState = {
  period: number;
  remainingMs: number;
  startedAt: string | null;
};

/** Tiempo que queda ahora mismo en el periodo */
export function currentRemaining(clock: ClockState, now: number = Date.now()): number {
  if (!clock.startedAt) return Math.max(0, clock.remainingMs);
  const elapsed = now - new Date(clock.startedAt).getTime();
  return Math.max(0, clock.remainingMs - elapsed);
}

/** Arrancar el reloj */
export function startClock(clock: ClockState, now: number = Date.now()): ClockState {
  if (clock.startedAt || clock.remainingMs <= 0) return clock;
  return { ...clock, startedAt: new Date(now).toISOString() };
}

/** Parar el reloj (guarda lo que queda) */
export function stopClock(clock: ClockState, now: number = Date.now()): ClockState {
  if (!clock.startedAt) return clock;
  return { ...clock, remainingMs: currentRemaining(clock, now), startedAt: null };
}

/** Ajustar el reloj a mano (+/- segundos), sin pasarse de la duración del periodo */
export function adjustClock(
  clock: ClockState,
  deltaMs: number,
  ctx: Pick<MatchContext, 'periods' | 'periodMinutes' | 'overtimeMinutes'>,
  now: number = Date.now(),
): ClockState {
  const stopped = stopClock(clock, now);
  const max = periodLengthMs(clock.period, ctx);
  const remainingMs = Math.min(max, Math.max(0, stopped.remainingMs + deltaMs));
  return { ...stopped, remainingMs, startedAt: clock.startedAt ? new Date(now).toISOString() : null };
}

export type LiveState = {
  score: { us: number; them: number };
  onCourt: string[];
  /** Faltas de cada jugador propio (personales, técnicas y antideportivas) */
  playerFouls: Record<string, number>;
  /** Técnicas y antideportivas de cada jugador propio (para la descalificación) */
  playerSpecialFouls: Record<string, { tecnica: number; antideportiva: number }>;
  /** Quién ganó el salto inicial (null si no se ha indicado) */
  jumpBall: Side | null;
  /** Faltas de cada dorsal rival */
  opponentFouls: Record<string, number>;
  /** Faltas de equipo en el periodo actual (prórrogas = último periodo) */
  teamFouls: { us: number; them: number };
  timeouts: { us: number; them: number };
  /** El periodo actual ya se ha cerrado (falta pasar al siguiente o terminar) */
  periodEnded: boolean;
  /** Dorsales del rival ya usados (para elegir rápido) */
  opponentNumbers: string[];
  /** Puntos de cada jugador propio (para mostrarlos en los botones) */
  playerPoints: Record<string, number>;
  lastEvents: GameEvent[];
};

/** Estado del directo a partir de las jugadas del partido */
export function deriveLiveState(events: readonly GameEvent[], period: number, regularPeriods: number): LiveState {
  const sorted = [...events].sort((a, b) => a.seq - b.seq);
  const s: LiveState = {
    score: { us: 0, them: 0 },
    onCourt: [],
    playerFouls: {},
    playerSpecialFouls: {},
    jumpBall: null,
    opponentFouls: {},
    teamFouls: { us: 0, them: 0 },
    timeouts: { us: 0, them: 0 },
    periodEnded: false,
    opponentNumbers: [],
    playerPoints: {},
    lastEvents: [],
  };
  const foulPeriod = Math.min(period, regularPeriods);
  const numbers = new Set<string>();

  for (const e of sorted) {
    const pts = eventPoints(e);
    s.score[e.team] += pts;
    if (pts && e.team === 'us' && e.player_id) s.playerPoints[e.player_id] = (s.playerPoints[e.player_id] ?? 0) + pts;
    if (e.opp_number) numbers.add(e.opp_number);
    switch (e.type) {
      case 'lineup':
        s.onCourt = lineupOf(e);
        break;
      case 'foul': {
        // La técnica al banquillo no es de ningún jugador ni cuenta como falta de equipo (FIBA)
        if (isBenchFoul(e)) break;
        if (e.team === 'us' && e.player_id) {
          s.playerFouls[e.player_id] = (s.playerFouls[e.player_id] ?? 0) + 1;
          const kind = foulKind(e);
          if (kind !== 'personal') {
            const sp = (s.playerSpecialFouls[e.player_id] ??= { tecnica: 0, antideportiva: 0 });
            sp[kind]++;
          }
        }
        if (e.team === 'them' && e.opp_number) s.opponentFouls[e.opp_number] = (s.opponentFouls[e.opp_number] ?? 0) + 1;
        if (Math.min(e.period, regularPeriods) === foulPeriod) s.teamFouls[e.team]++;
        break;
      }
      case 'jump_ball':
        s.jumpBall = e.team;
        break;
      case 'timeout':
        s.timeouts[e.team]++;
        break;
      case 'period_end':
        if (e.period === period) s.periodEnded = true;
        break;
      case 'period_start':
        if (e.period === period) s.periodEnded = false;
        break;
      default:
        break;
    }
  }
  s.opponentNumbers = [...numbers].sort((a, b) => Number(a) - Number(b) || a.length - b.length);
  s.lastEvents = sorted.filter((e) => e.type !== 'period_start').slice(-5).reverse();
  return s;
}

/**
 * ¿Ya no puede jugar? "fouls" = 5 faltas; "disqualified" = descalificado por 2 técnicas, 2
 * antideportivas o una de cada (reglas FIBA). null = puede seguir.
 */
export function playerOut(state: Pick<LiveState, 'playerFouls' | 'playerSpecialFouls'>, playerId: string): 'fouls' | 'disqualified' | null {
  const sp = state.playerSpecialFouls[playerId];
  if (sp && (sp.tecnica >= 2 || sp.antideportiva >= 2 || (sp.tecnica >= 1 && sp.antideportiva >= 1))) return 'disqualified';
  if ((state.playerFouls[playerId] ?? 0) >= FOUL_OUT) return 'fouls';
  return null;
}

/**
 * ¿Hay que preguntar por el salto inicial? Al principio del partido: primer periodo, reloj parado
 * y sin tocar, y sin ninguna jugada todavía (los cambios del quinteto no cuentan).
 */
export function needsJumpBall(events: readonly Pick<GameEvent, 'type'>[], clock: ClockState, fullPeriodMs: number): boolean {
  if (clock.period !== 1 || clock.startedAt || clock.remainingMs !== fullPeriodMs) return false;
  return !events.some((e) => e.type !== 'period_start' && e.type !== 'lineup');
}

/**
 * Tiempo muerto en curso: la última jugada es un tiempo muerto y el reloj está parado (para volver
 * a enseñar "Partido pausado" si se cierra la app durante el tiempo muerto).
 */
export function pendingTimeout(events: readonly Pick<GameEvent, 'type' | 'team' | 'seq'>[], clock: ClockState): Side | null {
  if (clock.startedAt) return null;
  const last = [...events].sort((a, b) => a.seq - b.seq).filter((e) => e.type !== 'period_start' && e.type !== 'period_end').at(-1);
  return last?.type === 'timeout' ? last.team : null;
}

/** El rival está en bonus (nosotros llevamos 4+ faltas de equipo) y viceversa */
export function inBonus(teamFouls: number): boolean {
  return teamFouls >= BONUS_FOULS;
}

export type PeriodEndAction = 'next_period' | 'overtime' | 'finish';

/**
 * Qué toca al acabar un periodo: siguiente cuarto, prórroga (empate al final) o terminar.
 */
export function afterPeriod(period: number, regularPeriods: number, score: { us: number; them: number }): PeriodEndAction {
  if (period < regularPeriods) return 'next_period';
  return score.us === score.them ? 'overtime' : 'finish';
}

/** Valida un cambio: 5 jugadores distintos, todos convocados */
export function validLineup(onCourt: readonly string[], squad: readonly string[]): boolean {
  return onCourt.length === 5 && new Set(onCourt).size === 5 && onCourt.every((id) => squad.includes(id));
}

/** Aplica un cambio: sale `out`, entra `inn` (manteniendo la posición en la lista) */
export function substitute(onCourt: readonly string[], out: string, inn: string): string[] {
  if (!onCourt.includes(out) || onCourt.includes(inn)) return [...onCourt];
  return onCourt.map((id) => (id === out ? inn : id));
}

/** Orden para insertar una jugada al final */
export function nextSeq(events: readonly Pick<GameEvent, 'seq'>[]): number {
  return events.reduce((max, e) => Math.max(max, e.seq), 0) + 1;
}

/**
 * Orden para insertar una jugada "olvidada" en su sitio (periodo y reloj): entre la última jugada
 * anterior y la primera posterior.
 */
export function seqForInsert(
  events: readonly Pick<GameEvent, 'seq' | 'period' | 'clock_ms'>[],
  period: number,
  clockMs: number,
): number {
  const sorted = [...events].sort((a, b) => a.seq - b.seq);
  // Posterior = periodo mayor, o mismo periodo con menos tiempo restante
  const after = sorted.find((e) => e.period > period || (e.period === period && e.clock_ms < clockMs));
  if (!after) return nextSeq(sorted);
  const idx = sorted.indexOf(after);
  const before = idx > 0 ? sorted[idx - 1].seq : 0;
  return (before + after.seq) / 2;
}

export const otherSide = (s: Side): Side => (s === 'us' ? 'them' : 'us');

/** Marcador después de cada jugada (para el repaso jugada a jugada) */
export function runningScore<E extends Pick<GameEvent, 'team' | 'type' | 'made'>>(events: readonly E[]): { e: E; us: number; them: number }[] {
  const out: { e: E; us: number; them: number }[] = [];
  let us = 0;
  let them = 0;
  for (const e of events) {
    const pts = eventPoints(e);
    if (e.team === 'us') us += pts;
    else them += pts;
    out.push({ e, us, them });
  }
  return out;
}
