/**
 * Comparar dos temporadas (promedios por partido). Lógica pura → __tests__/season-analysis-test.ts.
 */
import { fga, fgm, reb } from './engine';
import { aggregateTeam, commonStats, type PlayedMatch } from './season';
import type { StatKey } from './catalog';

export type ComparisonRow = { label: string; a: string; b: string; better: 'a' | 'b' | null };

type Metric = {
  label: string;
  requires?: StatKey[];
  value: (t: ReturnType<typeof aggregateTeam>) => number | null;
  higherIsBetter: boolean;
  format?: 'pct' | 'num';
};

const per = (n: number, g: number) => (g > 0 ? n / g : null);
const ratio = (m: number, a: number) => (a > 0 ? (100 * m) / a : null);

const METRICS: Metric[] = [
  { label: 'Partidos', value: (t) => t.games, higherIsBetter: true },
  { label: '% Victorias', value: (t) => ratio(t.wins, t.games), higherIsBetter: true, format: 'pct' },
  { label: 'Puntos a favor', value: (t) => per(t.us.pts, t.games), higherIsBetter: true },
  { label: 'Puntos en contra', value: (t) => per(t.them.pts, t.games), higherIsBetter: false },
  { label: '% Tiro de campo', value: (t) => ratio(fgm(t.us), fga(t.us)), higherIsBetter: true, format: 'pct' },
  { label: '% Triples', value: (t) => ratio(t.us.fg3m, t.us.fg3a), higherIsBetter: true, format: 'pct' },
  { label: '% Tiros libres', value: (t) => ratio(t.us.ftm, t.us.fta), higherIsBetter: true, format: 'pct' },
  { label: 'Rebotes', requires: ['reb_of', 'reb_def'], value: (t) => per(reb(t.us), t.games), higherIsBetter: true },
  { label: 'Asistencias', requires: ['ast'], value: (t) => per(t.us.ast, t.games), higherIsBetter: true },
  { label: 'Pérdidas', requires: ['tov'], value: (t) => per(t.us.tov, t.games), higherIsBetter: false },
  { label: 'Recuperaciones', requires: ['stl'], value: (t) => per(t.us.stl, t.games), higherIsBetter: true },
];

const fmt = (v: number | null, format: Metric['format']) =>
  v == null ? '—' : format === 'pct' ? `${Math.round(v)}%` : (Math.round(v * 10) / 10).toString().replace('.', ',');

export function compareSeasons(a: readonly PlayedMatch[], b: readonly PlayedMatch[]): ComparisonRow[] {
  const ta = aggregateTeam(a);
  const tb = aggregateTeam(b);
  const ea = commonStats(a);
  const eb = commonStats(b);
  return METRICS.filter((m) => !m.requires || (m.requires.every((k) => ea.includes(k) || a.length === 0) && m.requires.every((k) => eb.includes(k) || b.length === 0))).map((m) => {
    const va = m.value(ta);
    const vb = m.value(tb);
    let better: 'a' | 'b' | null = null;
    if (va != null && vb != null && va !== vb && m.label !== 'Partidos') {
      better = (va > vb) === m.higherIsBetter ? 'a' : 'b';
    }
    return { label: m.label, a: fmt(va, m.format), b: fmt(vb, m.format), better };
  });
}
