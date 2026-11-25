/**
 * Catálogo de estadísticas (funcionalidad 1). Lógica pura → __tests__/catalog-test.ts.
 *
 * - STAT_ITEMS: lo que se puede REGISTRAR durante el partido.
 * - Plantillas: Básico, Completo y "a la carta".
 * - METRICS: lo que se CALCULA y qué registros necesita cada cálculo.
 * Regla del producto: lo que no se registra no se puede calcular → al desactivar algo se avisa
 * de lo que se pierde (lostMetrics).
 */

export type StatKey =
  | 'tiros'
  | 'reb_of'
  | 'reb_def'
  | 'ast'
  | 'tov'
  | 'stl'
  | 'blk'
  | 'foul'
  | 'foul_drawn'
  | 'shot_map'
  | 'subs'
  | 'timeouts';

export type StatItem = {
  key: StatKey;
  label: string;
  description: string;
  /** Siempre activo: sin tiros no hay marcador, y los tiros se apuntan tocando el campo */
  core?: boolean;
};

export const STAT_ITEMS: readonly StatItem[] = [
  { key: 'tiros', label: 'Tiros', description: 'Tiros de 2, de 3 y libres, anotados y fallados. Siempre activo (es el marcador).', core: true },
  { key: 'subs', label: 'Cambios', description: 'Quién está en pista. Da los minutos, el +/- y los quintetos.' },
  { key: 'reb_of', label: 'Rebote ofensivo', description: 'Rebotes cogidos en el aro rival.' },
  { key: 'reb_def', label: 'Rebote defensivo', description: 'Rebotes cogidos en vuestro aro.' },
  { key: 'ast', label: 'Asistencias', description: 'Pase que acaba en canasta.' },
  { key: 'tov', label: 'Pérdidas', description: 'Balones perdidos (malos pases, pasos, campo atrás…).' },
  { key: 'stl', label: 'Recuperaciones', description: 'Balones robados.' },
  { key: 'blk', label: 'Tapones', description: 'Tiros taponados.' },
  { key: 'foul', label: 'Faltas cometidas', description: 'Faltas personales. Controla las 5 faltas y el bonus.' },
  { key: 'foul_drawn', label: 'Faltas recibidas', description: 'Faltas que le hacen al jugador.' },
  {
    key: 'shot_map',
    label: 'Mapa de tiro',
    description: 'Los tiros se apuntan tocando el campo desde donde fueron. Siempre activo.',
    core: true,
  },
  { key: 'timeouts', label: 'Tiempos muertos', description: 'Tiempos muertos pedidos por cada equipo.' },
];

export const ALL_STAT_KEYS: StatKey[] = STAT_ITEMS.map((s) => s.key);

/** Plantillas predefinidas */
export const TEMPLATE_KEYS: Record<'basico' | 'completo', StatKey[]> = {
  basico: ['tiros', 'subs', 'reb_of', 'reb_def', 'ast', 'foul', 'shot_map', 'timeouts'],
  completo: ALL_STAT_KEYS,
};

export type TemplateName = 'basico' | 'completo' | 'personalizado';

/** Siempre activas: los tiros (son el marcador) y el mapa de tiro (los tiros se apuntan en el campo) */
export const CORE_STATS: StatKey[] = STAT_ITEMS.filter((s) => s.core).map((s) => s.key);

/** Estadísticas activas de una plantilla (las básicas siempre van incluidas) */
export function resolveStats(template: TemplateName, custom?: readonly StatKey[] | null): StatKey[] {
  const base = template === 'personalizado' ? (custom ?? TEMPLATE_KEYS.completo) : TEMPLATE_KEYS[template];
  const set = new Set<StatKey>(base);
  for (const k of CORE_STATS) set.add(k);
  // Mantener el orden del catálogo
  return ALL_STAT_KEYS.filter((k) => set.has(k));
}

export type OpponentMode = 'jugadores' | 'equipo' | 'marcador';

// --- Métricas calculadas ------------------------------------------------------

export type MetricKey =
  | 'puntos'
  | 'porcentajes'
  | 'efg_ts'
  | 'rebotes'
  | 'asistencias'
  | 'perdidas'
  | 'recuperaciones'
  | 'tapones'
  | 'faltas'
  | 'minutos'
  | 'mas_menos'
  | 'quintetos'
  | 'valoracion'
  | 'posesiones'
  | 'ortg'
  | 'drtg'
  | 'pct_reb_of'
  | 'ast_tov'
  | 'mapa_tiro'
  | 'parciales';

export type Metric = {
  key: MetricKey;
  label: string;
  requires: StatKey[];
  /** Necesita la estadística del rival (modo "jugador a jugador" o "solo equipo") */
  needsOpponentDetail?: boolean;
};

export const METRICS: readonly Metric[] = [
  { key: 'puntos', label: 'Puntos y marcador', requires: ['tiros'] },
  { key: 'parciales', label: 'Parciales, rachas y ventajas', requires: ['tiros'] },
  { key: 'porcentajes', label: '% de tiro (2, 3 y libres)', requires: ['tiros'] },
  { key: 'efg_ts', label: 'eFG% y TS% (tiro efectivo)', requires: ['tiros'] },
  { key: 'rebotes', label: 'Rebotes totales', requires: ['reb_of', 'reb_def'] },
  { key: 'asistencias', label: 'Asistencias', requires: ['ast'] },
  { key: 'perdidas', label: 'Pérdidas', requires: ['tov'] },
  { key: 'recuperaciones', label: 'Recuperaciones', requires: ['stl'] },
  { key: 'tapones', label: 'Tapones', requires: ['blk'] },
  { key: 'faltas', label: 'Faltas y bonus', requires: ['foul'] },
  { key: 'minutos', label: 'Minutos jugados', requires: ['subs'] },
  { key: 'mas_menos', label: '+/- de cada jugador', requires: ['subs'] },
  { key: 'quintetos', label: 'Quintetos', requires: ['subs'] },
  {
    key: 'valoracion',
    label: 'Valoración',
    requires: ['tiros', 'reb_of', 'reb_def', 'ast', 'tov', 'stl', 'blk', 'foul', 'foul_drawn'],
  },
  { key: 'posesiones', label: 'Posesiones', requires: ['tiros', 'reb_of', 'tov'] },
  { key: 'ortg', label: 'Eficiencia ofensiva (ORtg)', requires: ['tiros', 'reb_of', 'tov'] },
  { key: 'drtg', label: 'Eficiencia defensiva (DRtg) y Net', requires: ['tiros', 'reb_of', 'tov'], needsOpponentDetail: true },
  { key: 'pct_reb_of', label: '% de rebote ofensivo', requires: ['reb_of', 'reb_def'], needsOpponentDetail: true },
  { key: 'ast_tov', label: 'Asistencias / pérdidas', requires: ['ast', 'tov'] },
  { key: 'mapa_tiro', label: 'Mapa de tiro', requires: ['shot_map'] },
];

const enabledSet = (enabled: Iterable<StatKey>) => new Set<StatKey>(enabled);

/** ¿Se puede calcular esta métrica con lo que se registra? */
export function isMetricAvailable(
  key: MetricKey,
  enabled: Iterable<StatKey>,
  opponentMode: OpponentMode = 'equipo',
): boolean {
  const metric = METRICS.find((m) => m.key === key);
  if (!metric) return false;
  const set = enabledSet(enabled);
  if (metric.needsOpponentDetail && opponentMode === 'marcador') return false;
  return metric.requires.every((r) => set.has(r));
}

export type LostMetric = { label: string; reasons: string[] };

/**
 * Qué se pierde con esta configuración: cada métrica no disponible con el motivo
 * (estadísticas desactivadas o rival registrado solo como marcador).
 */
export function lostMetrics(enabled: Iterable<StatKey>, opponentMode: OpponentMode = 'equipo'): LostMetric[] {
  const set = enabledSet(enabled);
  const lost: LostMetric[] = [];
  for (const m of METRICS) {
    const missing = m.requires.filter((r) => !set.has(r));
    const reasons = missing.map((k) => STAT_ITEMS.find((s) => s.key === k)!.label);
    if (m.needsOpponentDetail && opponentMode === 'marcador') reasons.push('estadística del rival');
    if (reasons.length > 0) lost.push({ label: m.label, reasons });
  }
  return lost;
}

/** Texto corto de la plantilla para listas: "Básico", "Completo" o "A la carta (8)" */
export function templateSummary(template: TemplateName, enabled: readonly StatKey[]): string {
  if (template === 'basico') return 'Básico';
  if (template === 'completo') return 'Completo';
  return `A la carta (${enabled.length})`;
}
