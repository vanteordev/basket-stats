import { computeMatch, type MatchStats } from '@/lib/stats/engine';
import { TEMPLATE_KEYS } from '@/lib/stats/catalog';
import { aggregateLineups, aggregatePlayers, aggregateTeam, commonStats, played, streakOf, type PlayedMatch } from '@/lib/stats/season';
import { analyzeMatch, analyzeSeason, fmt1, topicsToWork } from '@/lib/stats/analysis';
import { CTX, FIVE, lineup, oppShot, periodEnd, resetSeq, shot, stat } from '../test-utils/events';
import type { GameEvent } from '@/lib/stats/events';

beforeEach(resetSeq);

function match(id: string, date: string, events: GameEvent[], extra: Partial<PlayedMatch> = {}): PlayedMatch {
  return {
    id,
    date,
    opponent: `Rival ${id}`,
    isHome: true,
    enabled: TEMPLATE_KEYS.completo,
    squad: [...FIVE, 'f'],
    stats: computeMatch(events, CTX),
    ...extra,
  };
}
const repeat = (n: number, fn: () => GameEvent) => Array.from({ length: n }, fn);

describe('temporada', () => {
  it('balance, totales y racha actual', () => {
    const m1 = match('1', '2026-10-01', [shot('a', 'fg2', true)]); // victoria 2-0
    const m2 = match('2', '2026-10-08', [oppShot('fg2', true)]); // derrota
    const m3 = match('3', '2026-10-15', [oppShot('fg3', true)]); // derrota (la más reciente)
    const t = aggregateTeam([m1, m2, m3]);
    expect(t).toMatchObject({ games: 3, wins: 1, losses: 2, draws: 0, streak: 'D2' });
    expect(t.us.pts).toBe(2);
    expect(t.them.pts).toBe(5);
    expect(streakOf([])).toBeNull();
  });

  it('jugadores: partidos jugados (con cambios, solo si pisó pista o hizo algo), totales y partido a partido', () => {
    const m1 = match('1', '2026-10-01', [lineup(FIVE, 1, 600_000), shot('a', 'fg3', true), periodEnd(1)]);
    const m2 = match('2', '2026-10-08', [lineup(FIVE, 1, 600_000), shot('a', 'fg2', true), periodEnd(1)]);
    const r = aggregatePlayers([m1, m2], ['a', 'f']);
    expect(r.a.games).toBe(2);
    expect(r.a.total.pts).toBe(5);
    expect(r.a.log.map((g) => g.matchId)).toEqual(['2', '1']); // más reciente primero
    expect(r.f.games).toBe(0); // convocado pero no jugó
  });

  it('sin cambios registrados, convocado = jugó; no convocado = no jugó', () => {
    const m = match('1', '2026-10-01', [shot('a', 'fg2', true)], { enabled: ['tiros'], squad: ['a', 'f'] });
    expect(played(m, 'f')).toBe(true);
    expect(played(m, 'z')).toBe(false);
  });

  it('quintetos de la temporada sumados y ordenados por minutos', () => {
    const m1 = match('1', '2026-10-01', [lineup(FIVE, 1, 600_000), periodEnd(1)]);
    const m2 = match('2', '2026-10-08', [lineup(FIVE, 1, 600_000), periodEnd(1, 300_000)]);
    const l = aggregateLineups([m1, m2]);
    expect(l).toHaveLength(1);
    expect(l[0].secs).toBe(900);
  });

  it('estadísticas comunes a todos los partidos', () => {
    const a = match('1', '2026-10-01', [], { enabled: ['tiros', 'ast', 'tov'] });
    const b = match('2', '2026-10-08', [], { enabled: ['tiros', 'tov'] });
    expect(commonStats([a, b])).toEqual(['tiros', 'tov']);
    expect(commonStats([])).toEqual([]);
  });
});

describe('análisis de partido (motor de reglas)', () => {
  const names = { a: 'Juan G.', b: 'Leo', c: 'Ana', d: 'Iker', e: 'Sara', f: 'Pau' };
  const analyze = (stats: MatchStats, extra: Partial<Parameters<typeof analyzeMatch>[0]> = {}) =>
    analyzeMatch({ stats, enabled: TEMPLATE_KEYS.completo, opponentMode: 'equipo', periods: 4, names, starters: FIVE, ...extra });

  it('rebote ofensivo perdido por 5 o más', () => {
    const s = computeMatch([...repeat(2, () => stat('reb_of', 'us', 'a')), ...repeat(8, () => stat('reb_of', 'them'))], CTX);
    const i = analyze(s);
    expect(i.find((x) => x.id === 'oreb_bad')?.text).toBe('Habéis perdido el rebote ofensivo 2-8.');
    expect(i.find((x) => x.id === 'oreb_bad')?.topic).toBe('rebote');
  });

  it('con contexto de temporada: "en las derrotas os pasa en el X% de los partidos"', () => {
    const lossOreb = (id: string) =>
      match(id, `2026-10-0${id}`, [...repeat(6, () => stat('reb_of', 'them')), oppShot('fg2', true)]);
    const season = [lossOreb('1'), lossOreb('2'), match('3', '2026-10-03', [oppShot('fg2', true)])];
    const s = computeMatch(repeat(7, () => stat('reb_of', 'them')), CTX);
    const text = analyze(s, { season }).find((x) => x.id === 'oreb_bad')!.text;
    expect(text).toContain('en las derrotas os pasa en el 67% de los partidos');
  });

  it('sin estadística del rival (solo marcador) no habla de rebotes del rival', () => {
    const s = computeMatch(repeat(8, () => stat('reb_of', 'them')), CTX);
    expect(analyze(s, { opponentMode: 'marcador' }).some((x) => x.topic === 'rebote')).toBe(false);
  });

  it('tiros libres malos y triples buenos', () => {
    const s = computeMatch(
      [...repeat(4, () => shot('a', 'ft', true)), ...repeat(6, () => shot('a', 'ft', false)), ...repeat(6, () => shot('b', 'fg3', true)), ...repeat(6, () => shot('b', 'fg3', false))],
      CTX,
    );
    const i = analyze(s);
    expect(i.find((x) => x.id === 'ft_bad')?.text).toBe('Solo 40% en tiros libres (4/10): os habéis dejado 6 puntos.');
    expect(i.find((x) => x.id === 'fg3_good')).toBeDefined();
  });

  it('demasiadas pérdidas', () => {
    const s = computeMatch(repeat(18, () => stat('tov', 'us', 'a')), CTX);
    expect(analyze(s).find((x) => x.id === 'tov_many')?.text).toBe('Demasiadas pérdidas: 18.');
  });

  it('parcial en contra y ventaja desperdiciada', () => {
    const s = computeMatch(
      [...repeat(4, () => shot('a', 'fg3', true, { period: 1 })), ...repeat(7, () => oppShot('fg2', true, { period: 3 }))],
      CTX,
    );
    const i = analyze(s);
    expect(i.find((x) => x.id === 'run_bad')?.text).toBe('Os hicieron un parcial de 14-0.');
    expect(i.find((x) => x.id === 'blown_lead')?.text).toBe('Llegasteis a ganar de 12 y acabasteis perdiendo.');
    expect(i.find((x) => x.id === 'period_bad')?.text).toBe('El 3º cuarto lo perdisteis 0-14.');
  });

  it('eliminado por faltas, máximo anotador y puntos del banquillo', () => {
    const s = computeMatch([...repeat(5, () => stat('foul', 'us', 'b')), shot('a', 'fg3', true), shot('f', 'fg2', true)], CTX);
    const i = analyze(s);
    expect(i.find((x) => x.id === 'foul_out')?.text).toBe('Leo acabó eliminado por faltas.');
    expect(i.find((x) => x.id === 'top_scorer')?.text).toBe('Máximo anotador: Juan G. con 3 puntos.');
    expect(i.find((x) => x.id === 'bench')?.text).toBe('El banquillo anotó 2 puntos (40% del total).');
  });

  it('poco juego de pase', () => {
    const s = computeMatch([...repeat(10, () => shot('a', 'fg2', true)), stat('ast', 'us', 'b')], CTX);
    expect(analyze(s).find((x) => x.id === 'ast_low')?.text).toBe('Poco juego de pase: 1 asistencias en 10 canastas.');
  });

  it('mejor quinteto (con al menos 4 minutos juntos)', () => {
    const s = computeMatch([lineup(FIVE, 1, 600_000), shot('a', 'fg3', true, { clock_ms: 500_000 }), periodEnd(1)], CTX);
    expect(analyze(s).find((x) => x.id === 'best_lineup')?.text).toBe('Mejor quinteto: Juan G., Leo, Ana, Iker, Sara (+3 en 10 min).');
  });

  it('ordena: primero lo malo, luego lo bueno y al final los datos', () => {
    const s = computeMatch([...repeat(18, () => stat('tov', 'us', 'a')), ...repeat(6, () => shot('b', 'fg3', true)), ...repeat(6, () => shot('b', 'fg3', false))], CTX);
    const tones = analyze(s).map((x) => x.tone);
    expect(tones).toEqual([...tones].sort((a, b) => ['bad', 'good', 'info'].indexOf(a) - ['bad', 'good', 'info'].indexOf(b)));
  });

  it('temas a trabajar: los de lo negativo, del más repetido al menos', () => {
    expect(
      topicsToWork([
        { id: '1', tone: 'bad', text: '', topic: 'rebote' },
        { id: '2', tone: 'bad', text: '', topic: 'perdidas' },
        { id: '3', tone: 'bad', text: '', topic: 'rebote' },
        { id: '4', tone: 'good', text: '', topic: 'tiro_libre' },
      ]),
    ).toEqual(['rebote', 'perdidas']);
  });
});

describe('análisis de temporada', () => {
  const names = { a: 'Juan G.' };
  it('compara victorias y derrotas', () => {
    const win = (id: string) => match(id, `2026-10-0${id}`, [shot('a', 'fg2', true), stat('tov', 'us', 'a')]);
    const loss = (id: string) => match(id, `2026-10-0${id}`, [oppShot('fg2', true), ...repeat(8, () => stat('tov', 'us', 'a'))]);
    const i = analyzeSeason({ matches: [win('1'), loss('2'), loss('3')], enabled: TEMPLATE_KEYS.completo, opponentMode: 'equipo', periods: 4, names });
    expect(i.find((x) => x.id === 'record')?.text).toBe('Balance: 1 victorias y 2 derrotas en 3 partidos.');
    expect(i.find((x) => x.id === 's_tov')?.text).toBe('En las derrotas hacéis 7 pérdidas más de media (8 frente a 1).');
  });
  it('máximo anotador con 2 o más partidos', () => {
    const m = (id: string) => match(id, `2026-10-0${id}`, [shot('a', 'fg3', true), shot('a', 'fg2', true)]);
    const i = analyzeSeason({ matches: [m('1'), m('2')], enabled: TEMPLATE_KEYS.completo, opponentMode: 'equipo', periods: 4, names });
    expect(i.find((x) => x.id === 's_top')?.text).toBe('Máximo anotador: Juan G. con 5 puntos por partido.');
  });
  it('sin partidos no dice nada', () => {
    expect(analyzeSeason({ matches: [], enabled: TEMPLATE_KEYS.completo, opponentMode: 'equipo', periods: 4, names })).toEqual([]);
  });
  it('formato de números con coma decimal', () => {
    expect(fmt1(14.25)).toBe('14,3');
    expect(fmt1(7)).toBe('7');
  });
});
