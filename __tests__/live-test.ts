import {
  adjustClock,
  afterPeriod,
  currentRemaining,
  deriveLiveState,
  inBonus,
  needsJumpBall,
  nextSeq,
  pendingTimeout,
  playerOut,
  seqForInsert,
  startClock,
  stopClock,
  substitute,
  validLineup,
} from '@/lib/stats/live';
import { eventLabel, foulKind } from '@/lib/stats/events';
import { CTX, ev, FIVE, lineup, oppShot, periodEnd, periodStart, resetSeq, shot, stat } from '../test-utils/events';

beforeEach(resetSeq);

const T0 = Date.UTC(2026, 10, 28, 18, 0, 0);

describe('reloj', () => {
  it('parado: el tiempo no corre', () => {
    expect(currentRemaining({ period: 1, remainingMs: 600_000, startedAt: null }, T0 + 99_000)).toBe(600_000);
  });
  it('en marcha: descuenta el tiempo real transcurrido (sobrevive a cerrar la app)', () => {
    const c = startClock({ period: 1, remainingMs: 600_000, startedAt: null }, T0);
    expect(currentRemaining(c, T0 + 15_000)).toBe(585_000);
  });
  it('nunca baja de cero', () => {
    const c = startClock({ period: 1, remainingMs: 5_000, startedAt: null }, T0);
    expect(currentRemaining(c, T0 + 60_000)).toBe(0);
  });
  it('parar guarda lo que queda', () => {
    const c = stopClock(startClock({ period: 1, remainingMs: 600_000, startedAt: null }, T0), T0 + 30_000);
    expect(c).toEqual({ period: 1, remainingMs: 570_000, startedAt: null });
  });
  it('arrancar dos veces no reinicia; con el tiempo a cero no arranca', () => {
    const c = startClock({ period: 1, remainingMs: 600_000, startedAt: null }, T0);
    expect(startClock(c, T0 + 10_000)).toBe(c);
    const zero = { period: 1, remainingMs: 0, startedAt: null };
    expect(startClock(zero, T0)).toBe(zero);
  });
  it('ajustar a mano: suma/resta y no se pasa de la duración del periodo ni de cero', () => {
    const c = { period: 1, remainingMs: 300_000, startedAt: null };
    expect(adjustClock(c, 10_000, CTX, T0).remainingMs).toBe(310_000);
    expect(adjustClock(c, 999_000, CTX, T0).remainingMs).toBe(600_000);
    expect(adjustClock(c, -999_000, CTX, T0).remainingMs).toBe(0);
    expect(adjustClock({ period: 5, remainingMs: 290_000, startedAt: null }, 60_000, CTX, T0).remainingMs).toBe(300_000);
  });
  it('ajustar con el reloj en marcha lo deja en marcha', () => {
    const running = startClock({ period: 1, remainingMs: 300_000, startedAt: null }, T0);
    const adj = adjustClock(running, -5_000, CTX, T0 + 10_000);
    expect(adj.remainingMs).toBe(285_000);
    expect(adj.startedAt).not.toBeNull();
  });
});

describe('estado del directo', () => {
  it('marcador, puntos por jugador y quinteto en pista', () => {
    const s = deriveLiveState([lineup(FIVE, 1, 600_000), shot('a', 'fg3', true), shot('a', 'fg2', true), oppShot('fg2', true)], 1, 4);
    expect(s.score).toEqual({ us: 5, them: 2 });
    expect(s.playerPoints.a).toBe(5);
    expect(s.onCourt).toEqual(FIVE);
  });
  it('faltas personales, del rival por dorsal y de equipo solo del periodo actual', () => {
    const s = deriveLiveState(
      [
        stat('foul', 'us', 'a', { period: 1 }),
        stat('foul', 'us', 'a', { period: 2 }),
        stat('foul', 'us', 'b', { period: 2 }),
        stat('foul', 'them', null, { period: 2, opp_number: '9' }),
      ],
      2,
      4,
    );
    expect(s.playerFouls).toEqual({ a: 2, b: 1 });
    expect(s.opponentFouls).toEqual({ '9': 1 });
    expect(s.teamFouls).toEqual({ us: 2, them: 1 });
  });
  it('en la prórroga siguen contando las faltas de equipo del último cuarto', () => {
    const s = deriveLiveState([stat('foul', 'us', 'a', { period: 4 }), stat('foul', 'us', 'a', { period: 5 })], 5, 4);
    expect(s.teamFouls.us).toBe(2);
  });
  it('periodo cerrado y reabierto', () => {
    expect(deriveLiveState([periodStart(1), periodEnd(1)], 1, 4).periodEnded).toBe(true);
    expect(deriveLiveState([periodStart(1), periodEnd(1), periodStart(2)], 2, 4).periodEnded).toBe(false);
  });
  it('dorsales rivales usados, ordenados', () => {
    const s = deriveLiveState([oppShot('fg2', true, { opp_number: '12' }), oppShot('fg2', true, { opp_number: '4' }), oppShot('fg2', true, { opp_number: '4' })], 1, 4);
    expect(s.opponentNumbers).toEqual(['4', '12']);
  });
  it('últimas jugadas: la más reciente primero, sin los inicios de periodo', () => {
    const s = deriveLiveState([periodStart(1), shot('a', 'fg2', true), ev('timeout')], 1, 4);
    expect(s.lastEvents.map((e) => e.type)).toEqual(['timeout', 'fg2']);
  });
  it('tiempos muertos', () => {
    expect(deriveLiveState([ev('timeout', { team: 'them' })], 1, 4).timeouts).toEqual({ us: 0, them: 1 });
  });
});

describe('reglas del directo', () => {
  it('bonus desde la 4ª falta de equipo', () => {
    expect(inBonus(3)).toBe(false);
    expect(inBonus(4)).toBe(true);
  });
  it('qué toca al acabar un periodo', () => {
    expect(afterPeriod(2, 4, { us: 10, them: 10 })).toBe('next_period');
    expect(afterPeriod(4, 4, { us: 60, them: 60 })).toBe('overtime');
    expect(afterPeriod(4, 4, { us: 61, them: 60 })).toBe('finish');
    expect(afterPeriod(5, 4, { us: 70, them: 70 })).toBe('overtime');
  });
  it('cambios: válidos solo con 5 convocados distintos', () => {
    const squad = [...FIVE, 'f'];
    expect(validLineup(FIVE, squad)).toBe(true);
    expect(validLineup(['a', 'b', 'c', 'd'], squad)).toBe(false);
    expect(validLineup(['a', 'a', 'c', 'd', 'e'], squad)).toBe(false);
    expect(validLineup(['a', 'b', 'c', 'd', 'z'], squad)).toBe(false);
  });
  it('sustituir mantiene la posición; cambios imposibles no hacen nada', () => {
    expect(substitute(FIVE, 'c', 'f')).toEqual(['a', 'b', 'f', 'd', 'e']);
    expect(substitute(FIVE, 'z', 'f')).toEqual(FIVE);
    expect(substitute(FIVE, 'a', 'b')).toEqual(FIVE);
  });
});

describe('orden de las jugadas', () => {
  it('siguiente al final', () => {
    expect(nextSeq([])).toBe(1);
    expect(nextSeq([{ seq: 3 }, { seq: 7 }])).toBe(8);
  });
  it('insertar una jugada olvidada entre las de su momento', () => {
    const events = [
      { seq: 1, period: 1, clock_ms: 600_000 },
      { seq: 2, period: 1, clock_ms: 400_000 },
      { seq: 3, period: 2, clock_ms: 600_000 },
    ];
    expect(seqForInsert(events, 1, 500_000)).toBe(1.5);
    expect(seqForInsert(events, 1, 100_000)).toBe(2.5);
    expect(seqForInsert(events, 3, 300_000)).toBe(4);
    expect(seqForInsert(events, 1, 700_000)).toBe(0.5);
  });
});

describe('salto inicial, tiempo muerto y faltas técnicas/antideportivas', () => {
  const FULL = 600_000;
  const stopped = { period: 1, remainingMs: FULL, startedAt: null };
  it('el salto se pregunta solo al principio del partido, con el reloj sin tocar y sin jugadas', () => {
    expect(needsJumpBall([periodStart(1), lineup(FIVE, 1, FULL)], stopped, FULL)).toBe(true);
    expect(needsJumpBall([periodStart(1), ev('jump_ball', { team: 'them' })], stopped, FULL)).toBe(false);
    expect(needsJumpBall([periodStart(1), shot('a', 'fg2', true)], stopped, FULL)).toBe(false);
    expect(needsJumpBall([periodStart(1)], { ...stopped, remainingMs: FULL - 1000 }, FULL)).toBe(false);
    expect(needsJumpBall([periodStart(1)], { ...stopped, startedAt: new Date().toISOString() }, FULL)).toBe(false);
    expect(needsJumpBall([periodStart(2)], { ...stopped, period: 2 }, FULL)).toBe(false);
    const state = deriveLiveState([periodStart(1), ev('jump_ball', { team: 'them' })], 1, 4);
    expect(state.jumpBall).toBe('them');
    expect(eventLabel({ type: 'jump_ball', made: null })).toBe('Salto inicial ganado');
  });
  it('tiempo muerto pendiente: la última jugada es un tiempo muerto y el reloj está parado', () => {
    const evs = [periodStart(1), shot('a', 'fg2', true), stat('timeout', 'them')];
    expect(pendingTimeout(evs, stopped)).toBe('them');
    expect(pendingTimeout(evs, { ...stopped, startedAt: new Date().toISOString() })).toBeNull();
    expect(pendingTimeout([...evs, shot('a', 'fg2', true)], stopped)).toBeNull();
  });
  it('técnicas y antideportivas cuentan como faltas del jugador y de equipo; la del banquillo no', () => {
    const tec = (pid: string) => stat('foul', 'us', pid, { extra: JSON.stringify({ foul: 'tecnica' }) });
    const anti = (pid: string) => stat('foul', 'us', pid, { extra: JSON.stringify({ foul: 'antideportiva' }) });
    const bench = stat('foul', 'them', null, { extra: JSON.stringify({ foul: 'tecnica', bench: true }) });
    const s = deriveLiveState([tec('a'), stat('foul', 'us', 'a'), bench], 1, 4);
    expect(s.playerFouls.a).toBe(2);
    expect(s.teamFouls).toEqual({ us: 2, them: 0 });
    expect(foulKind(tec('a'))).toBe('tecnica');
    expect(foulKind(stat('foul', 'us', 'a'))).toBe('personal');
    expect(eventLabel(anti('a'))).toBe('Falta antideportiva');
    expect(eventLabel(bench)).toBe('Falta técnica al banquillo');
  });
  it('descalificado con 2 técnicas, 2 antideportivas o una de cada; eliminado con 5 faltas', () => {
    const tec = stat('foul', 'us', 'a', { extra: JSON.stringify({ foul: 'tecnica' }) });
    const anti = stat('foul', 'us', 'a', { extra: JSON.stringify({ foul: 'antideportiva' }) });
    const out = (evs: ReturnType<typeof stat>[]) => playerOut(deriveLiveState(evs, 1, 4), 'a');
    expect(out([tec])).toBeNull();
    expect(out([tec, tec])).toBe('disqualified');
    expect(out([anti, anti])).toBe('disqualified');
    expect(out([tec, anti])).toBe('disqualified');
    expect(out(Array.from({ length: 5 }, () => stat('foul', 'us', 'a')))).toBe('fouls');
    expect(out(Array.from({ length: 4 }, () => stat('foul', 'us', 'a')))).toBeNull();
  });
});
