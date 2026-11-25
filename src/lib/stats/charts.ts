/**
 * Datos de las gráficas del partido y de los PDF (pedido por el usuario el 2026-11-25). Funciones
 * puras → __tests__/charts-test.ts. Se dibujan en components/charts/Charts.tsx (pantalla, con
 * animación) y en lib/pdf/charts.ts (PDF, SVG fijo).
 *
 * Colores (comprobados con el validador de paletas para daltonismo, PROYECTO.md §4.3.1):
 * nuestro equipo en el naranja de la app, el rival en azul, y en el reparto de puntos un tercer
 * tono verde azulado para los tiros libres.
 */
import type { StatKey } from './catalog';
import type { Box } from './engine';

export const CHART_COLORS = {
  us: '#D9661F',
  them: '#257DE0',
  /** Fondo del anillo: el mismo naranja, muy claro */
  track: '#F6E0D2',
  fg2: '#D9661F',
  fg3: '#257DE0',
  ft: '#00A383',
  /** Diferencia a favor / en contra (significan bien/mal: colores de estado) */
  good: '#248A3D',
  bad: '#E5302F',
} as const;

// --- Anillos de % de tiro -------------------------------------------------------------

export type ShootingMeter = {
  key: 'fg2' | 'fg3' | 'ft';
  label: string;
  made: number;
  attempts: number;
  /** 0-1, null sin intentos */
  ratio: number | null;
};

export function shootingMeters(b: Box): ShootingMeter[] {
  const m = (key: ShootingMeter['key'], label: string, made: number, attempts: number): ShootingMeter => ({
    key,
    label,
    made,
    attempts,
    ratio: attempts > 0 ? made / attempts : null,
  });
  return [m('fg2', 'Tiros de 2', b.fg2m, b.fg2a), m('fg3', 'Triples', b.fg3m, b.fg3a), m('ft', 'Tiros libres', b.ftm, b.fta)];
}

/** "54%" o "—" */
export const ratioText = (r: number | null) => (r == null ? '—' : `${Math.round(r * 100)}%`);

// --- De dónde salen los puntos --------------------------------------------------------

export type PointsPart = { key: 'fg2' | 'fg3' | 'ft'; label: string; points: number; share: number; color: string };

export function pointsSplit(b: Box): PointsPart[] {
  const parts = [
    { key: 'fg2' as const, label: 'De 2', points: b.fg2m * 2, color: CHART_COLORS.fg2 },
    { key: 'fg3' as const, label: 'De 3', points: b.fg3m * 3, color: CHART_COLORS.fg3 },
    { key: 'ft' as const, label: 'Tiros libres', points: b.ftm, color: CHART_COLORS.ft },
  ];
  const total = parts.reduce((s, p) => s + p.points, 0);
  return parts.map((p) => ({ ...p, share: total > 0 ? p.points / total : 0 }));
}

// --- Comparativa con el rival ---------------------------------------------------------

export type CompareRow = { key: string; label: string; us: number; them: number };

/**
 * Filas "nosotros contra el rival" de lo que se registró. Sin estadística del rival (solo
 * marcador) no hay comparativa.
 */
export function compareRows(us: Box, them: Box, enabled: readonly StatKey[], opponentMode: 'jugadores' | 'equipo' | 'marcador'): CompareRow[] {
  if (opponentMode === 'marcador') return [];
  const has = (k: StatKey) => enabled.includes(k);
  const rows: CompareRow[] = [
    { key: 'pts', label: 'Puntos', us: us.pts, them: them.pts },
    { key: 'fgm', label: 'Canastas de campo', us: us.fg2m + us.fg3m, them: them.fg2m + them.fg3m },
    { key: 'fg3m', label: 'Triples', us: us.fg3m, them: them.fg3m },
  ];
  if (has('reb_of') && has('reb_def')) rows.push({ key: 'reb', label: 'Rebotes', us: us.oreb + us.dreb, them: them.oreb + them.dreb });
  if (has('reb_of')) rows.push({ key: 'oreb', label: 'Rebotes ofensivos', us: us.oreb, them: them.oreb });
  if (has('ast')) rows.push({ key: 'ast', label: 'Asistencias', us: us.ast, them: them.ast });
  if (has('tov')) rows.push({ key: 'tov', label: 'Pérdidas', us: us.tov, them: them.tov });
  if (has('stl')) rows.push({ key: 'stl', label: 'Recuperaciones', us: us.stl, them: them.stl });
  if (has('blk')) rows.push({ key: 'blk', label: 'Tapones', us: us.blk, them: them.blk });
  if (has('foul')) rows.push({ key: 'pf', label: 'Faltas', us: us.pf, them: them.pf });
  return rows;
}

// --- Ranking (anotadores, puntos por partido) ------------------------------------------

export type RankItem = { key: string; label: string; value: number };

/** Los que más puntos han hecho, de más a menos (sin los que no anotaron) */
export function topScorers(players: Record<string, Box>, name: (id: string) => string, limit = 6): RankItem[] {
  return Object.entries(players)
    .filter(([, b]) => b.pts > 0)
    .sort((a, b) => b[1].pts - a[1].pts)
    .slice(0, limit)
    .map(([id, b]) => ({ key: id, label: name(id), value: b.pts }));
}

// --- Geometría --------------------------------------------------------------------------

/** Longitud de la circunferencia de un anillo de radio r */
export const ringLength = (r: number) => 2 * Math.PI * r;

/** Desplazamiento del trazo para dibujar solo la parte `ratio` del anillo (0 = completo) */
export const ringOffset = (r: number, ratio: number) => ringLength(r) * (1 - Math.max(0, Math.min(1, ratio)));
