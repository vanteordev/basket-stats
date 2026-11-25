/**
 * Columnas del box score (tabla de estadísticas), compartidas por las pantallas y los PDF.
 * Solo se muestran las que se pueden calcular con lo registrado. Lógica pura.
 */
import type { StatKey } from './catalog';
import { fga, fgm, formatMinutes, reb, valuation, type Box } from './engine';

export type BoxColumn = {
  key: string;
  label: string;
  /** Explicación para la leyenda */
  title: string;
  requires: StatKey[];
  value: (b: Box, games?: number) => string;
  /** Valor numérico para ordenar */
  sort: (b: Box) => number;
};

const avg = (n: number, games?: number) => (games && games > 0 ? (Math.round((n / games) * 10) / 10).toString().replace('.', ',') : String(n));
const shots = (m: number, a: number, games?: number) => (games && games > 1 ? `${avg(m, games)}/${avg(a, games)}` : `${m}/${a}`);

export const BOX_COLUMNS: readonly BoxColumn[] = [
  { key: 'min', label: 'MIN', title: 'Minutos', requires: ['subs'], value: (b, g) => (g && g > 1 ? formatMinutes(b.secs / g) : formatMinutes(b.secs)), sort: (b) => b.secs },
  { key: 'pts', label: 'PTS', title: 'Puntos', requires: ['tiros'], value: (b, g) => avg(b.pts, g), sort: (b) => b.pts },
  { key: 't2', label: 'T2', title: 'Tiros de 2 (anotados/intentados)', requires: ['tiros'], value: (b, g) => shots(b.fg2m, b.fg2a, g), sort: (b) => b.fg2m },
  { key: 't3', label: 'T3', title: 'Triples (anotados/intentados)', requires: ['tiros'], value: (b, g) => shots(b.fg3m, b.fg3a, g), sort: (b) => b.fg3m },
  { key: 'tc_pct', label: '%TC', title: '% de tiros de campo', requires: ['tiros'], value: (b) => (fga(b) ? `${Math.round((100 * fgm(b)) / fga(b))}` : '—'), sort: (b) => (fga(b) ? fgm(b) / fga(b) : -1) },
  { key: 'tl', label: 'TL', title: 'Tiros libres (anotados/intentados)', requires: ['tiros'], value: (b, g) => shots(b.ftm, b.fta, g), sort: (b) => b.ftm },
  { key: 'ro', label: 'RO', title: 'Rebotes ofensivos', requires: ['reb_of'], value: (b, g) => avg(b.oreb, g), sort: (b) => b.oreb },
  { key: 'rd', label: 'RD', title: 'Rebotes defensivos', requires: ['reb_def'], value: (b, g) => avg(b.dreb, g), sort: (b) => b.dreb },
  { key: 'reb', label: 'REB', title: 'Rebotes totales', requires: ['reb_of', 'reb_def'], value: (b, g) => avg(reb(b), g), sort: (b) => reb(b) },
  { key: 'ast', label: 'AST', title: 'Asistencias', requires: ['ast'], value: (b, g) => avg(b.ast, g), sort: (b) => b.ast },
  { key: 'per', label: 'PER', title: 'Pérdidas', requires: ['tov'], value: (b, g) => avg(b.tov, g), sort: (b) => b.tov },
  { key: 'rec', label: 'REC', title: 'Recuperaciones', requires: ['stl'], value: (b, g) => avg(b.stl, g), sort: (b) => b.stl },
  { key: 'tap', label: 'TAP', title: 'Tapones', requires: ['blk'], value: (b, g) => avg(b.blk, g), sort: (b) => b.blk },
  { key: 'fc', label: 'FC', title: 'Faltas cometidas', requires: ['foul'], value: (b, g) => avg(b.pf, g), sort: (b) => b.pf },
  { key: 'fr', label: 'FR', title: 'Faltas recibidas', requires: ['foul_drawn'], value: (b, g) => avg(b.fd, g), sort: (b) => b.fd },
  {
    key: 'val',
    label: 'VAL',
    title: 'Valoración',
    requires: ['tiros', 'reb_of', 'reb_def', 'ast', 'tov', 'stl', 'blk', 'foul', 'foul_drawn'],
    value: (b, g) => avg(valuation(b), g),
    sort: (b) => valuation(b),
  },
  { key: 'pm', label: '+/-', title: 'Más/menos', requires: ['subs'], value: (b, g) => { const v = avg(b.pm, g); return b.pm > 0 ? `+${v}` : v; }, sort: (b) => b.pm },
];

/** Columnas visibles según lo registrado. `forOpponent` quita las que no aplican al rival. */
export function visibleColumns(enabled: readonly StatKey[], forOpponent = false): BoxColumn[] {
  return BOX_COLUMNS.filter((c) => c.requires.every((r) => enabled.includes(r)) && !(forOpponent && (c.key === 'min' || c.key === 'pm')));
}
