/**
 * Comparar a un jugador con una referencia y sacar sus puntos débiles (idea del reel 55, PROYECTO.md §15).
 * Referencias: la media del equipo en la temporada o el propio jugador la temporada anterior.
 * Solo porcentajes de tiro (por zonas si hay mapa de tiro, si no de 2 y de 3) y tiros libres, con un
 * mínimo de intentos para no sacar conclusiones de tres tiros. Reglas fijas, todo en el móvil.
 * Lógica pura → __tests__/reference-test.ts.
 */
import { shotsByZone, type Zone } from './court';
import type { Box, ShotPoint } from './engine';

export type ReferenceKind = 'equipo' | 'anterior';

export const REFERENCE_RULES = {
  /** Intentos mínimos del jugador en una zona para compararla */
  minAttempts: 5,
  /** Intentos mínimos de la referencia */
  minRefAttempts: 10,
  /** Diferencia (en puntos de porcentaje) a partir de la cual está por encima o por debajo */
  threshold: 5,
  /** Frases del informe de puntos débiles */
  maxWeakPoints: 3,
};

export type Level = 'arriba' | 'abajo' | 'igual' | 'pocos';

export type Metric = {
  id: Zone | 'tl' | 't2' | 't3';
  label: string;
  made: number;
  attempts: number;
  refMade: number;
  refAttempts: number;
  /** 0–100, redondeado; null sin intentos */
  pct: number | null;
  refPct: number | null;
  /** pct − refPct (null si falta alguno) */
  diff: number | null;
  level: Level;
};

const LABELS: Record<Metric['id'], string> = {
  pintura: 'Pintura',
  media: 'Media distancia',
  triple_esquina: 'Triple esquina',
  triple_frontal: 'Triple frontal',
  t2: 'Tiros de 2',
  t3: 'Triples',
  tl: 'Tiros libres',
};

/** "en la pintura", "en triples"… para las frases */
const WHERE: Record<Metric['id'], string> = {
  pintura: 'en la pintura',
  media: 'en media distancia',
  triple_esquina: 'en triples desde la esquina',
  triple_frontal: 'en triples frontales',
  t2: 'en tiros de 2',
  t3: 'en triples',
  tl: 'en tiros libres',
};

const pct = (m: number, a: number) => (a > 0 ? Math.round((100 * m) / a) : null);

function metric(id: Metric['id'], made: number, attempts: number, refMade: number, refAttempts: number): Metric {
  const p = pct(made, attempts);
  const r = pct(refMade, refAttempts);
  const diff = p != null && r != null ? p - r : null;
  const enough = attempts >= REFERENCE_RULES.minAttempts && refAttempts >= REFERENCE_RULES.minRefAttempts;
  const level: Level = !enough || diff == null ? 'pocos' : diff >= REFERENCE_RULES.threshold ? 'arriba' : diff <= -REFERENCE_RULES.threshold ? 'abajo' : 'igual';
  return { id, label: LABELS[id], made, attempts, refMade, refAttempts, pct: p, refPct: r, diff, level };
}

export type ShootingData = { total: Box; shots: readonly ShotPoint[] };

/**
 * Métricas del jugador frente a la referencia. Con mapa de tiro (`byZone`), las 4 zonas; sin él,
 * tiros de 2 y triples. Siempre los tiros libres.
 */
export function compareWithReference(player: ShootingData, ref: ShootingData, byZone: boolean): Metric[] {
  const out: Metric[] = [];
  if (byZone) {
    const p = shotsByZone(player.shots);
    const r = shotsByZone(ref.shots);
    for (const z of Object.keys(p) as Zone[]) out.push(metric(z, p[z].made, p[z].attempts, r[z].made, r[z].attempts));
  } else {
    out.push(metric('t2', player.total.fg2m, player.total.fg2a, ref.total.fg2m, ref.total.fg2a));
    out.push(metric('t3', player.total.fg3m, player.total.fg3a, ref.total.fg3m, ref.total.fg3a));
  }
  out.push(metric('tl', player.total.ftm, player.total.fta, ref.total.ftm, ref.total.fta));
  return out;
}

/**
 * Temporada anterior del jugador: la siguiente a la actual en su lista de temporadas (que llega
 * ordenada de la más reciente a la más antigua). Null si no tiene o si no está en la actual.
 */
export function previousSeason<T extends { season_id: string }>(seasons: readonly T[], currentId: string): T | null {
  const i = seasons.findIndex((s) => s.season_id === currentId);
  return i >= 0 ? (seasons[i + 1] ?? null) : null;
}

/** "del equipo", "de la temporada 2025-26" */
export function referenceOf(kind: ReferenceKind, seasonName?: string): string {
  return kind === 'equipo' ? 'del equipo' : `de la temporada ${seasonName ?? 'anterior'}`;
}

/**
 * Informe de puntos débiles: como mucho 3 frases con lo que más se aleja por debajo de la referencia
 * ("Tira el 38% en triples desde la esquina (5 de 13), frente al 52% del equipo."). Vacío si nada
 * está claramente por debajo o no hay tiros suficientes.
 */
export function weakPoints(metrics: readonly Metric[], refText: string): string[] {
  return metrics
    .filter((m) => m.level === 'abajo')
    .sort((a, b) => a.diff! - b.diff! || b.attempts - a.attempts)
    .slice(0, REFERENCE_RULES.maxWeakPoints)
    .map((m) => `Tira el ${m.pct}% ${WHERE[m.id]} (${m.made} de ${m.attempts}), frente al ${m.refPct}% ${refText}.`);
}

/** Por qué no hay frases: ninguna comparable o todas sin problemas */
export function weakPointsEmpty(metrics: readonly Metric[]): string {
  return metrics.every((m) => m.level === 'pocos')
    ? `Faltan tiros para comparar: hacen falta al menos ${REFERENCE_RULES.minAttempts} en una zona.`
    : `Nada está claramente por debajo de la referencia (${REFERENCE_RULES.threshold} puntos o más).`;
}

/** "+6", "−14", "=" para escribir la diferencia junto al color */
export function formatDiff(diff: number | null): string {
  if (diff == null) return '';
  if (diff === 0) return '=';
  return diff > 0 ? `+${diff}` : `−${Math.abs(diff)}`;
}
