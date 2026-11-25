/**
 * Análisis automático (funcionalidad 7): motor de REGLAS (sin IA) que convierte las estadísticas
 * en frases claras para el entrenador. Lógica pura → __tests__/analysis-test.ts.
 *
 * Cada frase lleva un `topic` para enlazarla con la biblioteca de ejercicios (v2).
 * Los umbrales están arriba para ajustarlos fácilmente con la experiencia del entrenador.
 */
import type { OpponentMode, StatKey } from './catalog';
import { efgPct, fga, fgm, reb, type MatchStats } from './engine';
import { periodName } from './events';
import { outcomeOf, type PlayedMatch } from './season';

export type Topic =
  | 'rebote'
  | 'perdidas'
  | 'tiro_libre'
  | 'tiro_exterior'
  | 'tiro_interior'
  | 'defensa'
  | 'juego_colectivo'
  | 'faltas'
  | 'final_partido'
  | 'concentracion';

export const TOPIC_LABELS: Record<Topic, string> = {
  rebote: 'Rebote',
  perdidas: 'Pérdidas / manejo de balón',
  tiro_libre: 'Tiros libres',
  tiro_exterior: 'Tiro exterior',
  tiro_interior: 'Finalización cerca del aro',
  defensa: 'Defensa',
  juego_colectivo: 'Juego colectivo / pase',
  faltas: 'Control de faltas',
  final_partido: 'Gestión del final de partido',
  concentracion: 'Concentración y parciales',
};

export type Tone = 'bad' | 'good' | 'info';

export type Insight = { id: string; tone: Tone; text: string; topic?: Topic };

/** Umbrales de las reglas (ajustables) */
export const RULES = {
  orebGap: 5,
  rebGap: 8,
  manyTurnovers: 18,
  turnoverGap: 6,
  minFta: 8,
  badFtPct: 60,
  goodFtPct: 80,
  minFg3a: 12,
  badFg3Pct: 25,
  goodFg3Pct: 40,
  minFg2a: 20,
  badFg2Pct: 40,
  periodGap: 8,
  bigRun: 10,
  blownLead: 10,
  lowAstRatio: 0.4,
  highAstRatio: 0.65,
  minFgmForAst: 10,
  minLineupSecs: 240,
  badOppEfg: 55,
  manySteals: 10,
  seasonMinLosses: 2,
  seasonFrequency: 0.6,
};

/** Número con coma decimal: 14.25 → "14,3" */
export const fmt1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '');
const pctOf = (m: number, a: number) => (a > 0 ? Math.round((m / a) * 100) : 0);

export type MatchAnalysisInput = {
  stats: MatchStats;
  enabled: readonly StatKey[];
  opponentMode: OpponentMode;
  periods: number;
  /** Nombre corto de cada jugador propio */
  names: Record<string, string>;
  /** Ids titulares (para los puntos del banquillo) */
  starters: readonly string[];
  /** Otros partidos de la temporada (para dar contexto: "en las derrotas os pasa…") */
  season?: readonly PlayedMatch[];
};

const ORDER: Record<Tone, number> = { bad: 0, good: 1, info: 2 };
const sortInsights = (list: Insight[]) => list.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);

/** Frases del análisis de un partido */
export function analyzeMatch(input: MatchAnalysisInput): Insight[] {
  const { stats, enabled, opponentMode, periods, names, starters } = input;
  const us = stats.us;
  const them = stats.them;
  const has = (k: StatKey) => enabled.includes(k);
  const oppDetail = opponentMode !== 'marcador';
  const out: Insight[] = [];
  const lost = us.pts < them.pts;
  const name = (id: string) => names[id] ?? 'Jugador';

  // --- Rebote ---
  if (has('reb_of') && oppDetail) {
    const gap = them.oreb - us.oreb;
    if (gap >= RULES.orebGap) {
      let text = `Habéis perdido el rebote ofensivo ${us.oreb}-${them.oreb}.`;
      const ctx = seasonFrequency(input.season, (m) => m.stats.them.oreb - m.stats.us.oreb >= RULES.orebGap);
      if (ctx) text = `Habéis perdido el rebote ofensivo ${us.oreb}-${them.oreb}; en las derrotas os pasa en el ${ctx}% de los partidos.`;
      out.push({ id: 'oreb_bad', tone: 'bad', text, topic: 'rebote' });
    } else if (-gap >= RULES.orebGap) {
      out.push({ id: 'oreb_good', tone: 'good', text: `Dominio del rebote ofensivo: ${us.oreb}-${them.oreb}.`, topic: 'rebote' });
    }
  }
  if (has('reb_of') && has('reb_def') && oppDetail) {
    const gap = reb(them) - reb(us);
    if (gap >= RULES.rebGap) {
      out.push({ id: 'reb_bad', tone: 'bad', text: `El rival cogió ${gap} rebotes más (${reb(us)}-${reb(them)}).`, topic: 'rebote' });
    }
  }

  // --- Pérdidas ---
  if (has('tov')) {
    if (us.tov >= RULES.manyTurnovers) {
      out.push({ id: 'tov_many', tone: 'bad', text: `Demasiadas pérdidas: ${us.tov}.`, topic: 'perdidas' });
    } else if (oppDetail && us.tov - them.tov >= RULES.turnoverGap) {
      out.push({ id: 'tov_gap', tone: 'bad', text: `Perdisteis ${us.tov - them.tov} balones más que el rival (${us.tov}-${them.tov}).`, topic: 'perdidas' });
    }
  }
  if (has('stl') && us.stl >= RULES.manySteals) {
    out.push({ id: 'stl_good', tone: 'good', text: `Gran defensa en las líneas de pase: ${us.stl} recuperaciones.`, topic: 'defensa' });
  }

  // --- Tiro ---
  if (us.fta >= RULES.minFta) {
    const p = pctOf(us.ftm, us.fta);
    if (p < RULES.badFtPct) {
      out.push({
        id: 'ft_bad',
        tone: 'bad',
        text: `Solo ${p}% en tiros libres (${us.ftm}/${us.fta}): os habéis dejado ${us.fta - us.ftm} puntos.`,
        topic: 'tiro_libre',
      });
    } else if (p >= RULES.goodFtPct) {
      out.push({ id: 'ft_good', tone: 'good', text: `Muy bien desde el tiro libre: ${p}% (${us.ftm}/${us.fta}).`, topic: 'tiro_libre' });
    }
  }
  if (us.fg3a >= RULES.minFg3a) {
    const p = pctOf(us.fg3m, us.fg3a);
    if (p < RULES.badFg3Pct) {
      out.push({ id: 'fg3_bad', tone: 'bad', text: `Mal día en el triple: ${us.fg3m}/${us.fg3a} (${p}%).`, topic: 'tiro_exterior' });
    } else if (p >= RULES.goodFg3Pct) {
      out.push({ id: 'fg3_good', tone: 'good', text: `Acierto exterior: ${us.fg3m}/${us.fg3a} en triples (${p}%).`, topic: 'tiro_exterior' });
    }
  }
  if (us.fg2a >= RULES.minFg2a && pctOf(us.fg2m, us.fg2a) < RULES.badFg2Pct) {
    out.push({
      id: 'fg2_bad',
      tone: 'bad',
      text: `Poco acierto cerca del aro: ${us.fg2m}/${us.fg2a} en tiros de 2 (${pctOf(us.fg2m, us.fg2a)}%).`,
      topic: 'tiro_interior',
    });
  }

  // --- Defensa ---
  if (oppDetail && fga(them) >= 20) {
    const e = efgPct(them);
    if (e != null && e >= RULES.badOppEfg) {
      out.push({ id: 'def_efg', tone: 'bad', text: `El rival tiró con mucha comodidad (${fmt1(e)}% de tiro efectivo).`, topic: 'defensa' });
    }
  }

  // --- Parciales y rachas ---
  const worst = [...stats.periodScores].sort((a, b) => a.us - a.them - (b.us - b.them))[0];
  if (worst && worst.them - worst.us >= RULES.periodGap) {
    out.push({
      id: 'period_bad',
      tone: 'bad',
      text: `El ${periodName(worst.period, periods).toLowerCase()} lo perdisteis ${worst.us}-${worst.them}.`,
      topic: 'concentracion',
    });
  }
  const best = [...stats.periodScores].sort((a, b) => b.us - b.them - (a.us - a.them))[0];
  if (best && best.us - best.them >= RULES.periodGap) {
    out.push({ id: 'period_good', tone: 'good', text: `Gran ${periodName(best.period, periods).toLowerCase()}: ${best.us}-${best.them}.` });
  }
  if (stats.biggestRun.them >= RULES.bigRun) {
    out.push({ id: 'run_bad', tone: 'bad', text: `Os hicieron un parcial de ${stats.biggestRun.them}-0.`, topic: 'concentracion' });
  }
  if (stats.biggestRun.us >= RULES.bigRun) {
    out.push({ id: 'run_good', tone: 'good', text: `Llegasteis a hacer un parcial de ${stats.biggestRun.us}-0.` });
  }
  if (lost && stats.largestLead.us >= RULES.blownLead) {
    out.push({
      id: 'blown_lead',
      tone: 'bad',
      text: `Llegasteis a ganar de ${stats.largestLead.us} y acabasteis perdiendo.`,
      topic: 'final_partido',
    });
  }

  // --- Juego colectivo ---
  if (has('ast') && fgm(us) >= RULES.minFgmForAst) {
    const ratio = us.ast / fgm(us);
    if (ratio < RULES.lowAstRatio) {
      out.push({
        id: 'ast_low',
        tone: 'bad',
        text: `Poco juego de pase: ${us.ast} asistencias en ${fgm(us)} canastas.`,
        topic: 'juego_colectivo',
      });
    } else if (ratio >= RULES.highAstRatio) {
      out.push({ id: 'ast_high', tone: 'good', text: `Buen juego colectivo: ${us.ast} asistencias en ${fgm(us)} canastas.`, topic: 'juego_colectivo' });
    }
  }

  // --- Faltas ---
  if (has('foul')) {
    const fouledOut = Object.entries(stats.players)
      .filter(([, b]) => b.pf >= 5)
      .map(([id]) => name(id));
    if (fouledOut.length > 0) {
      out.push({
        id: 'foul_out',
        tone: 'bad',
        text: `${fouledOut.join(', ')} ${fouledOut.length === 1 ? 'acabó eliminado' : 'acabaron eliminados'} por faltas.`,
        topic: 'faltas',
      });
    }
  }

  // --- Datos destacados ---
  const scorers = Object.entries(stats.players).sort((a, b) => b[1].pts - a[1].pts);
  if (scorers[0] && scorers[0][1].pts > 0) {
    out.push({ id: 'top_scorer', tone: 'info', text: `Máximo anotador: ${name(scorers[0][0])} con ${scorers[0][1].pts} puntos.` });
  }
  if (starters.length > 0 && us.pts > 0) {
    const bench = Object.entries(stats.players)
      .filter(([id]) => !starters.includes(id))
      .reduce((s, [, b]) => s + b.pts, 0);
    out.push({ id: 'bench', tone: 'info', text: `El banquillo anotó ${bench} puntos (${pctOf(bench, us.pts)}% del total).` });
  }
  if (has('subs')) {
    const pm = Object.entries(stats.players).sort((a, b) => b[1].pm - a[1].pm);
    if (pm[0] && pm[0][1].pm > 0) {
      out.push({ id: 'best_pm', tone: 'info', text: `Mejor +/-: ${name(pm[0][0])} (+${pm[0][1].pm}).` });
    }
    const lineups = stats.lineups.filter((l) => l.secs >= RULES.minLineupSecs);
    const bestLineup = [...lineups].sort((a, b) => b.ptsFor - b.ptsAgainst - (a.ptsFor - a.ptsAgainst))[0];
    if (bestLineup && bestLineup.ptsFor - bestLineup.ptsAgainst > 0) {
      const diff = bestLineup.ptsFor - bestLineup.ptsAgainst;
      out.push({
        id: 'best_lineup',
        tone: 'good',
        text: `Mejor quinteto: ${bestLineup.ids.map(name).join(', ')} (+${diff} en ${Math.round(bestLineup.secs / 60)} min).`,
      });
    }
  }

  return sortInsights(out);
}

/**
 * Porcentaje de derrotas de la temporada en que se cumple `cond` (si hay suficientes derrotas y
 * es frecuente). null si no aporta.
 */
function seasonFrequency(season: readonly PlayedMatch[] | undefined, cond: (m: PlayedMatch) => boolean): number | null {
  if (!season) return null;
  const losses = season.filter((m) => outcomeOf(m) === 'derrota');
  if (losses.length < RULES.seasonMinLosses) return null;
  const freq = losses.filter(cond).length / losses.length;
  return freq >= RULES.seasonFrequency ? Math.round(freq * 100) : null;
}

// --- Temporada ------------------------------------------------------------------

export type SeasonAnalysisInput = {
  matches: readonly PlayedMatch[];
  enabled: readonly StatKey[];
  opponentMode: OpponentMode;
  periods: number;
  names: Record<string, string>;
};

const avg = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

/** Frases del análisis de la temporada (compara victorias y derrotas) */
export function analyzeSeason(input: SeasonAnalysisInput): Insight[] {
  const { matches, enabled, opponentMode, periods, names } = input;
  const out: Insight[] = [];
  if (matches.length === 0) return out;
  const wins = matches.filter((m) => outcomeOf(m) === 'victoria');
  const losses = matches.filter((m) => outcomeOf(m) === 'derrota');
  const has = (k: StatKey) => enabled.includes(k);
  const oppDetail = opponentMode !== 'marcador';

  out.push({
    id: 'record',
    tone: 'info',
    text: `Balance: ${wins.length} victorias y ${losses.length} derrotas en ${matches.length} partidos.`,
  });

  if (wins.length > 0 && losses.length > 0) {
    const compare = (
      id: string,
      value: (m: PlayedMatch) => number,
      minDiff: number,
      phrase: (w: number, l: number) => string,
      topic: Topic,
      higherIsBad: boolean,
    ) => {
      const w = avg(wins.map(value));
      const l = avg(losses.map(value));
      const diff = higherIsBad ? l - w : w - l;
      if (diff >= minDiff) out.push({ id, tone: 'bad', text: phrase(w, l), topic });
    };

    if (has('tov')) {
      compare('s_tov', (m) => m.stats.us.tov, 3, (w, l) => `En las derrotas hacéis ${fmt1(l - w)} pérdidas más de media (${fmt1(l)} frente a ${fmt1(w)}).`, 'perdidas', true);
    }
    if (has('reb_of') && oppDetail) {
      compare(
        's_oreb',
        (m) => m.stats.us.oreb - m.stats.them.oreb,
        3,
        (w, l) => `El rebote ofensivo marca la diferencia: en las victorias ganáis esa lucha por ${fmt1(w)} de media y en las derrotas por ${fmt1(l)}.`,
        'rebote',
        false,
      );
    }
    compare(
      's_fg3',
      (m) => (m.stats.us.fg3a ? (100 * m.stats.us.fg3m) / m.stats.us.fg3a : 0),
      8,
      (w, l) => `En las derrotas tiráis peor de 3: ${Math.round(l)}% frente a ${Math.round(w)}% en las victorias.`,
      'tiro_exterior',
      false,
    );
    compare('s_opp_pts', (m) => m.stats.them.pts, 10, (w, l) => `En las derrotas encajáis ${fmt1(l)} puntos de media (${fmt1(w)} en las victorias).`, 'defensa', true);

    const freq = seasonFrequency(matches, (m) => m.stats.them.oreb - m.stats.us.oreb >= RULES.orebGap);
    if (freq && has('reb_of') && oppDetail) {
      out.push({ id: 's_oreb_freq', tone: 'bad', text: `Perdéis el rebote ofensivo por ${RULES.orebGap} o más en el ${freq}% de las derrotas.`, topic: 'rebote' });
    }
  }

  // Tiros libres de la temporada
  const ftm = matches.reduce((s, m) => s + m.stats.us.ftm, 0);
  const fta = matches.reduce((s, m) => s + m.stats.us.fta, 0);
  if (fta >= 20 && pctOf(ftm, fta) < RULES.badFtPct) {
    out.push({ id: 's_ft', tone: 'bad', text: `Tiros libres de la temporada: ${pctOf(ftm, fta)}% (${ftm}/${fta}).`, topic: 'tiro_libre' });
  }

  // Peor y mejor cuarto de media
  const byPeriod = new Map<number, number[]>();
  matches.forEach((m) =>
    m.stats.periodScores.filter((p) => p.period <= periods).forEach((p) => byPeriod.set(p.period, [...(byPeriod.get(p.period) ?? []), p.us - p.them])),
  );
  const periodAvgs = [...byPeriod.entries()].map(([p, diffs]) => ({ p, d: avg(diffs) }));
  const worst = periodAvgs.sort((a, b) => a.d - b.d)[0];
  if (worst && worst.d <= -3 && matches.length >= 2) {
    out.push({
      id: 's_period',
      tone: 'bad',
      text: `El ${periodName(worst.p, periods).toLowerCase()} es vuestro punto débil: lo perdéis de media por ${fmt1(-worst.d)}.`,
      topic: 'concentracion',
    });
  }
  const bestP = [...periodAvgs].sort((a, b) => b.d - a.d)[0];
  if (bestP && bestP.d >= 3 && matches.length >= 2) {
    out.push({ id: 's_period_good', tone: 'good', text: `El ${periodName(bestP.p, periods).toLowerCase()} es vuestro mejor momento: lo ganáis de media por ${fmt1(bestP.d)}.` });
  }

  // Máximo anotador (promedio, con 2+ partidos)
  const totals = new Map<string, { pts: number; games: number }>();
  matches.forEach((m) =>
    Object.entries(m.stats.players).forEach(([id, b]) => {
      const t = totals.get(id) ?? { pts: 0, games: 0 };
      t.pts += b.pts;
      t.games += 1;
      totals.set(id, t);
    }),
  );
  const top = [...totals.entries()].filter(([, t]) => t.games >= 2).sort((a, b) => b[1].pts / b[1].games - a[1].pts / a[1].games)[0];
  if (top) {
    out.push({ id: 's_top', tone: 'info', text: `Máximo anotador: ${names[top[0]] ?? 'Jugador'} con ${fmt1(top[1].pts / top[1].games)} puntos por partido.` });
  }

  out.push({
    id: 's_pts',
    tone: 'info',
    text: `Anotáis ${fmt1(avg(matches.map((m) => m.stats.us.pts)))} puntos por partido y encajáis ${fmt1(avg(matches.map((m) => m.stats.them.pts)))}.`,
  });

  return sortInsights(out);
}

/** Temas a trabajar (los de las frases negativas), del más repetido al menos */
export function topicsToWork(insights: readonly Insight[]): Topic[] {
  const count = new Map<Topic, number>();
  insights.filter((i) => i.tone === 'bad' && i.topic).forEach((i) => count.set(i.topic!, (count.get(i.topic!) ?? 0) + 1));
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
}
