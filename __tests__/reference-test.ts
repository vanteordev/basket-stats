import { emptyBox, type Box, type ShotPoint } from '@/lib/stats/engine';
import { compareWithReference, formatDiff, previousSeason, referenceOf, REFERENCE_RULES, weakPoints, weakPointsEmpty } from '@/lib/stats/reference';

/** Posiciones de cada zona (coordenadas normalizadas de media cancha) */
const AT = {
  pintura: { x: 0.5, y: 0.1 },
  media: { x: 0.5, y: 0.46 },
  triple_esquina: { x: 0.02, y: 0.05 },
  triple_frontal: { x: 0.5, y: 0.7 },
} as const;

function shots(zone: keyof typeof AT, made: number, attempts: number): ShotPoint[] {
  return Array.from({ length: attempts }, (_, i) => ({
    team: 'us' as const,
    playerId: 'p',
    oppNumber: null,
    type: zone.startsWith('triple') ? ('fg3' as const) : ('fg2' as const),
    made: i < made,
    ...AT[zone],
    period: 1,
  }));
}
const box = (p: Partial<Box>): Box => ({ ...emptyBox(), ...p });

describe('Comparar con una referencia', () => {
  const team = {
    total: box({ ftm: 70, fta: 100 }),
    shots: [...shots('pintura', 30, 50), ...shots('media', 20, 50), ...shots('triple_esquina', 13, 25), ...shots('triple_frontal', 10, 30)],
  };

  it('por zonas: porcentaje, referencia, diferencia y nivel', () => {
    const player = {
      total: box({ ftm: 9, fta: 10 }),
      shots: [...shots('pintura', 7, 10), ...shots('media', 4, 10), ...shots('triple_esquina', 5, 13), ...shots('triple_frontal', 1, 3)],
    };
    const m = compareWithReference(player, team, true);
    expect(m.map((x) => [x.id, x.pct, x.refPct, x.diff, x.level])).toEqual([
      ['pintura', 70, 60, 10, 'arriba'],
      ['media', 40, 40, 0, 'igual'],
      ['triple_esquina', 38, 52, -14, 'abajo'],
      ['triple_frontal', 33, 33, 0, 'pocos'], // 3 tiros: menos del mínimo
      ['tl', 90, 70, 20, 'arriba'],
    ]);
  });

  it('sin mapa de tiro: tiros de 2, triples y libres desde la estadística', () => {
    const player = { total: box({ fg2m: 10, fg2a: 30, fg3m: 6, fg3a: 15, ftm: 5, fta: 12 }), shots: [] };
    const ref = { total: box({ fg2m: 100, fg2a: 200, fg3m: 30, fg3a: 100, ftm: 70, fta: 100 }), shots: [] };
    const m = compareWithReference(player, ref, false);
    expect(m.map((x) => [x.id, x.pct, x.refPct, x.level])).toEqual([
      ['t2', 33, 50, 'abajo'],
      ['t3', 40, 30, 'arriba'],
      ['tl', 42, 70, 'abajo'],
    ]);
  });

  it('el umbral marca la frontera de "por encima" y "por debajo"', () => {
    const t = REFERENCE_RULES.threshold;
    const ref = { total: box({ ftm: 50, fta: 100 }), shots: [] };
    const at = (made: number) => compareWithReference({ total: box({ ftm: made, fta: 100 }), shots: [] }, ref, false)[2].level;
    expect(at(50 + t)).toBe('arriba');
    expect(at(50 + t - 1)).toBe('igual');
    expect(at(50 - t)).toBe('abajo');
    expect(at(50 - t + 1)).toBe('igual');
  });

  it('una referencia con pocos tiros tampoco sirve', () => {
    const m = compareWithReference({ total: box({ ftm: 2, fta: 10 }), shots: [] }, { total: box({ ftm: 8, fta: 9 }), shots: [] }, false);
    expect(m[2].level).toBe('pocos');
  });
});

describe('Informe de puntos débiles', () => {
  const ref = {
    total: box({ ftm: 75, fta: 100 }),
    shots: [...shots('pintura', 30, 50), ...shots('media', 20, 50), ...shots('triple_esquina', 13, 25), ...shots('triple_frontal', 12, 30)],
  };

  it('como mucho 3 frases, de lo que más se aleja a lo que menos (empates: más tiros y luego el orden de la cancha), con las cifras reales', () => {
    const player = {
      total: box({ ftm: 6, fta: 10 }),
      shots: [...shots('pintura', 4, 10), ...shots('media', 2, 10), ...shots('triple_esquina', 5, 13), ...shots('triple_frontal', 2, 10)],
    };
    const m = compareWithReference(player, ref, true);
    expect(weakPoints(m, referenceOf('equipo'))).toEqual([
      'Tira el 40% en la pintura (4 de 10), frente al 60% del equipo.',
      'Tira el 20% en media distancia (2 de 10), frente al 40% del equipo.',
      'Tira el 20% en triples frontales (2 de 10), frente al 40% del equipo.',
    ]);
  });

  it('frente a la temporada anterior y en tiros libres', () => {
    const m = compareWithReference({ total: box({ ftm: 5, fta: 10 }), shots: [] }, { total: box({ ftm: 80, fta: 100 }), shots: [] }, false);
    expect(weakPoints(m, referenceOf('anterior', '2025-26'))).toEqual(['Tira el 50% en tiros libres (5 de 10), frente al 80% de la temporada 2025-26.']);
  });

  it('sin nada por debajo o sin tiros suficientes, lo explica', () => {
    const good = compareWithReference({ total: box({ ftm: 9, fta: 10 }), shots: [] }, ref, false);
    expect(weakPoints(good, 'del equipo')).toEqual([]);
    expect(weakPointsEmpty(good)).toMatch(/Nada está claramente por debajo/);
    const few = compareWithReference({ total: box({ ftm: 1, fta: 2 }), shots: [] }, ref, false);
    expect(weakPointsEmpty(few)).toBe('Faltan tiros para comparar: hacen falta al menos 5 en una zona.');
  });

  it('diferencias escritas con signo', () => {
    expect(formatDiff(6)).toBe('+6');
    expect(formatDiff(-14)).toBe('−14');
    expect(formatDiff(0)).toBe('=');
    expect(formatDiff(null)).toBe('');
  });
});

describe('Temporada anterior', () => {
  const seasons = [
    { season_id: 's3', name: '2026-27' },
    { season_id: 's2', name: '2025-26' },
    { season_id: 's1', name: '2024-25' },
  ];
  it('la siguiente de la lista (de la más reciente a la más antigua)', () => {
    expect(previousSeason(seasons, 's3')?.name).toBe('2025-26');
    expect(previousSeason(seasons, 's2')?.name).toBe('2024-25');
  });
  it('sin anterior o sin estar en la temporada actual, ninguna', () => {
    expect(previousSeason(seasons, 's1')).toBeNull();
    expect(previousSeason(seasons, 'otra')).toBeNull();
    expect(previousSeason([], 's1')).toBeNull();
  });
});
