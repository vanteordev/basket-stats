import {
  addBox,
  computeAdvanced,
  computeMatch,
  efgPct,
  emptyBox,
  formatMinutes,
  lineupKey,
  pct,
  perGame,
  possessions,
  tsPct,
  valuation,
} from '@/lib/stats/engine';
import { TEMPLATE_KEYS } from '@/lib/stats/catalog';
import { CTX, ev, FIVE, lineup, oppShot, periodEnd, periodStart, resetSeq, shot, stat } from '../test-utils/events';

beforeEach(resetSeq);

describe('computeMatch — marcador y box score', () => {
  it('suma puntos por tipo de tiro y separa anotados y fallados', () => {
    const s = computeMatch(
      [shot('a', 'fg2', true), shot('a', 'fg2', false), shot('a', 'fg3', true), shot('b', 'ft', true), shot('b', 'ft', false)],
      CTX,
    );
    expect(s.us.pts).toBe(6);
    expect(s.players.a).toMatchObject({ pts: 5, fg2m: 1, fg2a: 2, fg3m: 1, fg3a: 1 });
    expect(s.players.b).toMatchObject({ pts: 1, ftm: 1, fta: 2 });
  });

  it('el rival suma a su equipo y a su dorsal (modo jugador a jugador)', () => {
    const s = computeMatch([oppShot('fg3', true, { opp_number: '7' }), oppShot('fg2', true), oppShot('ft', false, { opp_number: '7' })], CTX);
    expect(s.them.pts).toBe(5);
    expect(s.opponents['7']).toMatchObject({ pts: 3, fg3m: 1, fta: 1, ftm: 0 });
  });

  it('cuenta rebotes, asistencias, pérdidas, robos, tapones y faltas', () => {
    const s = computeMatch(
      [
        stat('reb_of', 'us', 'a'),
        stat('reb_def', 'us', 'a'),
        stat('ast', 'us', 'b'),
        stat('tov', 'us', 'b'),
        stat('stl', 'us', 'c'),
        stat('blk', 'us', 'c'),
        stat('foul', 'us', 'd'),
        stat('foul_drawn', 'us', 'd'),
        stat('reb_def', 'them'),
      ],
      CTX,
    );
    expect(s.players.a).toMatchObject({ oreb: 1, dreb: 1 });
    expect(s.players.b).toMatchObject({ ast: 1, tov: 1 });
    expect(s.players.c).toMatchObject({ stl: 1, blk: 1 });
    expect(s.players.d).toMatchObject({ pf: 1, fd: 1 });
    expect(s.them.dreb).toBe(1);
  });

  it('parciales por periodo', () => {
    const s = computeMatch(
      [shot('a', 'fg2', true, { period: 1 }), oppShot('fg3', true, { period: 1 }), shot('a', 'fg3', true, { period: 2 }), oppShot('ft', true, { period: 5 })],
      CTX,
    );
    expect(s.periodScores).toEqual([
      { period: 1, us: 2, them: 3 },
      { period: 2, us: 3, them: 0 },
      { period: 5, us: 0, them: 1 },
    ]);
  });

  it('faltas de equipo por periodo: las prórrogas cuentan como el último periodo', () => {
    const s = computeMatch(
      [stat('foul', 'us', 'a', { period: 1 }), stat('foul', 'us', 'b', { period: 4 }), stat('foul', 'us', 'b', { period: 5 }), stat('foul', 'them', null, { period: 2 })],
      CTX,
    );
    expect(s.teamFouls.us).toEqual({ 1: 1, 4: 2 });
    expect(s.teamFouls.them).toEqual({ 2: 1 });
  });

  it('tiempos muertos por equipo', () => {
    const s = computeMatch([ev('timeout', { team: 'us' }), ev('timeout', { team: 'them' }), ev('timeout', { team: 'them' })], CTX);
    expect(s.timeouts).toEqual({ us: 1, them: 2 });
  });

  it('procesa las jugadas por orden (seq), no por orden de la lista', () => {
    const a = shot('a', 'fg2', true);
    const b = oppShot('fg2', true);
    const s = computeMatch([b, a], CTX);
    expect(s.scoreFlow.map((f) => [f.us, f.them])).toEqual([
      [2, 0],
      [2, 2],
    ]);
  });
});

describe('computeMatch — rachas y ventajas', () => {
  it('mayor parcial seguido de cada equipo', () => {
    const s = computeMatch(
      [shot('a', 'fg3', true), shot('a', 'fg2', true), oppShot('fg2', true), oppShot('fg2', true), oppShot('fg3', true), shot('a', 'ft', true)],
      CTX,
    );
    expect(s.biggestRun).toEqual({ us: 5, them: 7 });
  });

  it('mayor ventaja y cambios de líder (el empate no cuenta como cambio)', () => {
    const s = computeMatch(
      [shot('a', 'fg3', true), shot('a', 'fg3', true), oppShot('fg3', true), oppShot('fg3', true), oppShot('fg2', true), shot('a', 'fg2', true)],
      CTX,
    );
    // 3-0, 6-0, 6-3, 6-6, 6-8, 8-8
    expect(s.largestLead).toEqual({ us: 6, them: 2 });
    expect(s.leadChanges).toBe(1);
  });
});

describe('computeMatch — minutos, +/- y quintetos', () => {
  const bench = ['a', 'b', 'c', 'd', 'f'];

  it('minutos por tramos entre cambios, con fin de periodo', () => {
    const s = computeMatch([periodStart(1), lineup(FIVE, 1, 600_000), lineup(bench, 1, 240_000), periodEnd(1, 0)], CTX);
    expect(s.players.a.secs).toBe(600);
    expect(s.players.e.secs).toBe(360);
    expect(s.players.f.secs).toBe(240);
  });

  it('un periodo sin "fin" explícito cuenta entero al pasar al siguiente', () => {
    const s = computeMatch([lineup(FIVE, 1, 600_000), periodStart(2), periodEnd(2, 0)], CTX);
    expect(s.players.a.secs).toBe(1200);
  });

  it('partido en curso: cuenta hasta el reloj actual', () => {
    const s = computeMatch([periodStart(1), lineup(FIVE, 1, 600_000)], { ...CTX, live: { period: 1, clockMs: 450_000 } });
    expect(s.players.a.secs).toBe(150);
  });

  it('las prórrogas duran lo configurado (5 min)', () => {
    const s = computeMatch([lineup(FIVE, 5, 300_000), periodEnd(5, 0)], CTX);
    expect(s.players.a.secs).toBe(300);
  });

  it('un cambio entre periodos (reloj parado) no suma minutos', () => {
    const s = computeMatch([lineup(FIVE, 1, 600_000), periodEnd(1, 0), lineup(bench, 1, 0), periodStart(2), periodEnd(2, 0)], CTX);
    expect(s.players.e.secs).toBe(600);
    expect(s.players.f.secs).toBe(600);
    expect(s.players.a.secs).toBe(1200);
  });

  it('+/- solo para los que están en pista', () => {
    const s = computeMatch([lineup(FIVE, 1, 600_000), shot('a', 'fg3', true), lineup(bench, 1, 500_000), oppShot('fg2', true)], CTX);
    expect(s.players.a.pm).toBe(1);
    expect(s.players.e.pm).toBe(3);
    expect(s.players.f.pm).toBe(-2);
  });

  it('quintetos: minutos, puntos a favor y en contra', () => {
    const s = computeMatch(
      [lineup(FIVE, 1, 600_000), shot('a', 'fg2', true, { clock_ms: 550_000 }), lineup(bench, 1, 480_000), oppShot('fg3', true, { clock_ms: 400_000 }), periodEnd(1, 0)],
      CTX,
    );
    const first = s.lineups.find((l) => lineupKey(l.ids) === lineupKey(FIVE))!;
    const second = s.lineups.find((l) => lineupKey(l.ids) === lineupKey(bench))!;
    expect(first).toMatchObject({ secs: 120, ptsFor: 2, ptsAgainst: 0 });
    expect(second).toMatchObject({ secs: 480, ptsFor: 0, ptsAgainst: 3 });
    expect(s.lineups[0].ids).toEqual(second.ids); // ordenados por minutos
  });

  it('sin cambios registrados no hay minutos ni +/-', () => {
    const s = computeMatch([shot('a', 'fg2', true)], CTX);
    expect(s.players.a.secs).toBe(0);
    expect(s.players.a.pm).toBe(0);
    expect(s.lineups).toEqual([]);
  });
});

describe('mapa de tiro', () => {
  it('guarda solo los tiros de campo con posición', () => {
    const s = computeMatch([shot('a', 'fg3', true, { x: 0.1, y: 0.2 }), shot('a', 'fg2', false), shot('a', 'ft', true, { x: 0.5, y: 0.3 })], CTX);
    expect(s.shots).toEqual([{ team: 'us', playerId: 'a', oppNumber: null, type: 'fg3', made: true, x: 0.1, y: 0.2, period: 1 }]);
  });
});

describe('fórmulas', () => {
  const box = { ...emptyBox(), pts: 20, fg2m: 5, fg2a: 10, fg3m: 2, fg3a: 6, ftm: 4, fta: 5, oreb: 2, dreb: 4, ast: 3, tov: 2, stl: 1, blk: 1, pf: 3, fd: 2 };

  it('valoración FEB', () => {
    // 20 + 6 + 3 + 1 + 1 + 2 − (16−7) − (5−4) − 2 − 3 = 18
    expect(valuation(box)).toBe(18);
  });
  it('posesiones = TCI − RO + PER + 0,44·TLI', () => {
    expect(possessions(box)).toBeCloseTo(16 - 2 + 2 + 0.44 * 5);
  });
  it('eFG% y TS%', () => {
    expect(efgPct(box)).toBe(50); // (7 + 1) / 16
    expect(tsPct(box)).toBe(54.9); // 20 / (2 · 18,2) = 0,5494
  });
  it('porcentaje sin intentos → null', () => {
    expect(pct(0, 0)).toBeNull();
    expect(pct(1, 3)).toBe(33.3);
  });
  it('sumar y promediar box scores', () => {
    const two = addBox(box, box);
    expect(two.pts).toBe(40);
    expect(perGame(two, 2).pts).toBe(20);
    expect(perGame(two, 0).pts).toBe(0);
    expect(perGame({ ...emptyBox(), pts: 10 }, 3).pts).toBe(3.3);
  });
  it('formato de minutos', () => {
    expect(formatMinutes(0)).toBe('0:00');
    expect(formatMinutes(605.4)).toBe('10:05');
  });
});

describe('computeAdvanced — respeta lo que se registra', () => {
  const us = { ...emptyBox(), pts: 70, fg2m: 20, fg2a: 40, fg3m: 6, fg3a: 20, ftm: 12, fta: 16, oreb: 10, dreb: 25, ast: 15, tov: 12 };
  const them = { ...emptyBox(), pts: 60, fg2m: 18, fg2a: 42, fg3m: 4, fg3a: 18, ftm: 12, fta: 14, oreb: 8, dreb: 22, tov: 15 };

  it('Completo + rival por equipo: todo disponible', () => {
    const a = computeAdvanced(us, them, TEMPLATE_KEYS.completo, 'equipo');
    expect(a.possUs).toBeCloseTo(60 - 10 + 12 + 7.04, 1);
    expect(a.ortg).not.toBeNull();
    expect(a.drtg).not.toBeNull();
    expect(a.net).toBeCloseTo(a.ortg! - a.drtg!, 1);
    expect(a.orbPct).toBe(31.3); // 10 / (10 + 22)
    expect(a.astTov).toBe(1.25);
  });
  it('rival solo marcador: sin DRtg, Net ni % rebote ofensivo', () => {
    const a = computeAdvanced(us, them, TEMPLATE_KEYS.completo, 'marcador');
    expect(a.ortg).not.toBeNull();
    expect(a.drtg).toBeNull();
    expect(a.net).toBeNull();
    expect(a.orbPct).toBeNull();
    expect(a.oppEfg).toBeNull();
  });
  it('Básico (sin pérdidas): sin posesiones ni eficiencias', () => {
    const a = computeAdvanced(us, them, TEMPLATE_KEYS.basico, 'equipo');
    expect(a.possUs).toBeNull();
    expect(a.ortg).toBeNull();
    expect(a.astTov).toBeNull();
    expect(a.efg).not.toBeNull();
  });
});
