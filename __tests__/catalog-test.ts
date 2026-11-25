import {
  ALL_STAT_KEYS,
  isMetricAvailable,
  lostMetrics,
  resolveStats,
  TEMPLATE_KEYS,
  templateSummary,
} from '@/lib/stats/catalog';
import { eventLabel, eventPoints, formatClock, lineupOf, periodLabel, periodName } from '@/lib/stats/events';

describe('catálogo de estadísticas', () => {
  it('Completo incluye todo y Básico es un subconjunto con tiros', () => {
    expect(resolveStats('completo')).toEqual(ALL_STAT_KEYS);
    const basico = resolveStats('basico');
    expect(basico).toContain('tiros');
    expect(basico.every((k) => ALL_STAT_KEYS.includes(k))).toBe(true);
    expect(basico.length).toBeLessThan(ALL_STAT_KEYS.length);
  });
  it('a la carta: los tiros y el mapa de tiro se añaden siempre y se respeta el orden del catálogo', () => {
    expect(resolveStats('personalizado', ['ast', 'reb_of'])).toEqual(['tiros', 'reb_of', 'ast', 'shot_map']);
  });
  it('a la carta sin selección → como Completo', () => {
    expect(resolveStats('personalizado', null)).toEqual(ALL_STAT_KEYS);
  });
  it('resumen de la plantilla', () => {
    expect(templateSummary('basico', TEMPLATE_KEYS.basico)).toBe('Básico');
    expect(templateSummary('personalizado', ['tiros', 'ast'])).toBe('A la carta (2)');
  });
});

describe('dependencias: lo que no se registra no se puede calcular', () => {
  it('sin pérdidas no hay posesiones ni eficiencias', () => {
    const enabled = resolveStats('personalizado', ['reb_of', 'reb_def']);
    expect(isMetricAvailable('posesiones', enabled)).toBe(false);
    expect(isMetricAvailable('ortg', enabled)).toBe(false);
    const lost = lostMetrics(enabled).find((l) => l.label.startsWith('Posesiones'));
    expect(lost?.reasons).toEqual(['Pérdidas']);
  });
  it('sin cambios no hay minutos, +/- ni quintetos', () => {
    const enabled = resolveStats('personalizado', ['ast']);
    expect(isMetricAvailable('minutos', enabled)).toBe(false);
    expect(isMetricAvailable('quintetos', enabled)).toBe(false);
  });
  it('el rival solo como marcador impide DRtg y % de rebote ofensivo', () => {
    expect(isMetricAvailable('drtg', ALL_STAT_KEYS, 'marcador')).toBe(false);
    expect(isMetricAvailable('drtg', ALL_STAT_KEYS, 'equipo')).toBe(true);
    const lost = lostMetrics(ALL_STAT_KEYS, 'marcador').map((l) => l.label);
    expect(lost).toContain('% de rebote ofensivo');
  });
  it('con Completo y rival por equipo no se pierde nada', () => {
    expect(lostMetrics(ALL_STAT_KEYS, 'equipo')).toEqual([]);
  });
  it('métrica desconocida → no disponible', () => {
    expect(isMetricAvailable('nope' as never, ALL_STAT_KEYS)).toBe(false);
  });
});

describe('jugadas: textos y utilidades', () => {
  it('puntos de cada jugada', () => {
    expect(eventPoints({ type: 'fg3', made: 1 })).toBe(3);
    expect(eventPoints({ type: 'fg2', made: 0 })).toBe(0);
    expect(eventPoints({ type: 'ft', made: 1 })).toBe(1);
    expect(eventPoints({ type: 'reb_of', made: null })).toBe(0);
  });
  it('descripción de las jugadas', () => {
    expect(eventLabel({ type: 'fg3', made: 1 })).toBe('Triple anotado');
    expect(eventLabel({ type: 'ft', made: 0 })).toBe('Tiro libre fallado');
    expect(eventLabel({ type: 'tov', made: null })).toBe('Pérdida');
  });
  it('reloj: minutos y, en el último minuto, décimas', () => {
    expect(formatClock(600_000)).toBe('10:00');
    expect(formatClock(605_000)).toBe('10:05');
    expect(formatClock(60_500)).toBe('1:01');
    expect(formatClock(9_500)).toBe('0:09.5');
    expect(formatClock(-5)).toBe('0:00.0');
  });
  it('nombres de periodo', () => {
    expect(periodLabel(2, 4)).toBe('2C');
    expect(periodLabel(5, 4)).toBe('PR1');
    expect(periodLabel(1, 2)).toBe('P1');
    expect(periodName(3, 4)).toBe('3º cuarto');
    expect(periodName(6, 4)).toBe('Prórroga 2');
    expect(periodName(2, 2)).toBe('2ª parte');
  });
  it('jugadores en pista de un cambio (y JSON roto → vacío)', () => {
    expect(lineupOf({ extra: '{"onCourt":["a","b"]}' })).toEqual(['a', 'b']);
    expect(lineupOf({ extra: 'roto' })).toEqual([]);
    expect(lineupOf({ extra: null })).toEqual([]);
  });
});
