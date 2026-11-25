/**
 * Motor de cálculo (funcionalidad 3). Convierte la lista de jugadas de un partido en
 * estadísticas: box score de cada jugador y de cada equipo, parciales, rachas, minutos,
 * +/-, quintetos y estadísticas avanzadas. Lógica pura → __tests__/engine-test.ts.
 */
import { isMetricAvailable, type OpponentMode, type StatKey } from './catalog';
import { eventPoints, isFieldGoal, lineupOf, type GameEvent, type Side } from './events';

export type Box = {
  pts: number;
  fg2m: number;
  fg2a: number;
  fg3m: number;
  fg3a: number;
  ftm: number;
  fta: number;
  oreb: number;
  dreb: number;
  ast: number;
  tov: number;
  stl: number;
  blk: number;
  pf: number;
  fd: number;
  /** Segundos en pista (solo con cambios activados) */
  secs: number;
  /** +/- (solo con cambios activados) */
  pm: number;
};

export const emptyBox = (): Box => ({
  pts: 0,
  fg2m: 0,
  fg2a: 0,
  fg3m: 0,
  fg3a: 0,
  ftm: 0,
  fta: 0,
  oreb: 0,
  dreb: 0,
  ast: 0,
  tov: 0,
  stl: 0,
  blk: 0,
  pf: 0,
  fd: 0,
  secs: 0,
  pm: 0,
});

export const fgm = (b: Box) => b.fg2m + b.fg3m;
export const fga = (b: Box) => b.fg2a + b.fg3a;
export const reb = (b: Box) => b.oreb + b.dreb;

/** Valoración (fórmula FEB, sin tapones recibidos) */
export function valuation(b: Box): number {
  return (
    b.pts + reb(b) + b.ast + b.stl + b.blk + b.fd - (fga(b) - fgm(b)) - (b.fta - b.ftm) - b.tov - b.pf
  );
}

/** Porcentaje 0–100 con un decimal, o null si no hay intentos */
export function pct(made: number, attempts: number): number | null {
  return attempts > 0 ? Math.round((made / attempts) * 1000) / 10 : null;
}

/** Suma de dos box scores */
export function addBox(a: Box, b: Box): Box {
  const r = emptyBox();
  (Object.keys(r) as (keyof Box)[]).forEach((k) => (r[k] = a[k] + b[k]));
  return r;
}

/** Box score dividido entre partidos (promedios, un decimal) */
export function perGame(b: Box, games: number): Box {
  const r = emptyBox();
  if (games <= 0) return r;
  (Object.keys(r) as (keyof Box)[]).forEach((k) => (r[k] = Math.round((b[k] / games) * 10) / 10));
  return r;
}

/** Suma un evento de estadística a un box score */
function applyStat(box: Box, e: GameEvent) {
  switch (e.type) {
    case 'fg2':
      box.fg2a++;
      if (e.made) {
        box.fg2m++;
        box.pts += 2;
      }
      break;
    case 'fg3':
      box.fg3a++;
      if (e.made) {
        box.fg3m++;
        box.pts += 3;
      }
      break;
    case 'ft':
      box.fta++;
      if (e.made) {
        box.ftm++;
        box.pts += 1;
      }
      break;
    case 'reb_of':
      box.oreb++;
      break;
    case 'reb_def':
      box.dreb++;
      break;
    case 'ast':
      box.ast++;
      break;
    case 'tov':
      box.tov++;
      break;
    case 'stl':
      box.stl++;
      break;
    case 'blk':
      box.blk++;
      break;
    case 'foul':
      box.pf++;
      break;
    case 'foul_drawn':
      box.fd++;
      break;
    default:
      break;
  }
}

export type MatchContext = {
  periods: number;
  periodMinutes: number;
  overtimeMinutes: number;
  /**
   * Partido en curso: periodo y tiempo que queda ahora mismo, para contar los minutos del
   * periodo que aún no ha terminado.
   */
  live?: { period: number; clockMs: number };
};

export function periodLengthMs(period: number, ctx: Pick<MatchContext, 'periods' | 'periodMinutes' | 'overtimeMinutes'>) {
  return (period <= ctx.periods ? ctx.periodMinutes : ctx.overtimeMinutes) * 60_000;
}

export type LineupStats = {
  /** Ids ordenados de los 5 jugadores */
  ids: string[];
  secs: number;
  ptsFor: number;
  ptsAgainst: number;
};

export type ShotPoint = {
  team: Side;
  playerId: string | null;
  oppNumber: string | null;
  type: 'fg2' | 'fg3';
  made: boolean;
  x: number;
  y: number;
  period: number;
};

export type MatchStats = {
  us: Box;
  them: Box;
  /** Box de cada jugador propio (por id) */
  players: Record<string, Box>;
  /** Box de cada dorsal rival (modo "jugador a jugador") */
  opponents: Record<string, Box>;
  periodScores: { period: number; us: number; them: number }[];
  lineups: LineupStats[];
  shots: ShotPoint[];
  /** Mayor parcial seguido de cada equipo (p. ej. 12-0 → 12) */
  biggestRun: { us: number; them: number };
  /** Mayor ventaja de cada equipo */
  largestLead: { us: number; them: number };
  leadChanges: number;
  /** Evolución del marcador tras cada canasta (para gráficas) */
  scoreFlow: { period: number; clockMs: number; us: number; them: number }[];
  /** Faltas de equipo por periodo (las prórrogas cuentan como el último periodo) */
  teamFouls: { us: Record<number, number>; them: Record<number, number> };
  timeouts: { us: number; them: number };
};

/** Clave estable de un quinteto */
export const lineupKey = (ids: readonly string[]) => [...ids].sort().join('|');

/**
 * Calcula todas las estadísticas de un partido a partir de sus jugadas.
 * Las jugadas se procesan en orden de `seq`.
 */
export function computeMatch(events: readonly GameEvent[], ctx: MatchContext): MatchStats {
  const sorted = [...events].sort((a, b) => a.seq - b.seq);

  const stats: MatchStats = {
    us: emptyBox(),
    them: emptyBox(),
    players: {},
    opponents: {},
    periodScores: [],
    lineups: [],
    shots: [],
    biggestRun: { us: 0, them: 0 },
    largestLead: { us: 0, them: 0 },
    leadChanges: 0,
    scoreFlow: [],
    teamFouls: { us: {}, them: {} },
    timeouts: { us: 0, them: 0 },
  };

  const playerBox = (id: string) => (stats.players[id] ??= emptyBox());
  const oppBox = (n: string) => (stats.opponents[n] ??= emptyBox());
  const lineupMap = new Map<string, LineupStats>();
  const lineupStats = (ids: string[]) => {
    const key = lineupKey(ids);
    let l = lineupMap.get(key);
    if (!l) {
      l = { ids: [...ids].sort(), secs: 0, ptsFor: 0, ptsAgainst: 0 };
      lineupMap.set(key, l);
    }
    return l;
  };
  const periodScore = (p: number) => {
    let ps = stats.periodScores.find((x) => x.period === p);
    if (!ps) {
      ps = { period: p, us: 0, them: 0 };
      stats.periodScores.push(ps);
    }
    return ps;
  };

  // --- Minutos: tramos del reloj entre cambios ---
  let onCourt: string[] = [];
  let period = 0;
  /** Reloj al empezar el tramo actual (null = el periodo no está en juego) */
  let segStart: number | null = null;

  const closeSegment = (clockEnd: number) => {
    if (segStart === null) return;
    const secs = Math.max(0, (segStart - clockEnd) / 1000);
    if (secs > 0 && onCourt.length > 0) {
      onCourt.forEach((id) => (playerBox(id).secs += secs));
      lineupStats(onCourt).secs += secs;
    }
    segStart = clockEnd;
  };

  const enterPeriod = (p: number) => {
    if (p === period) return;
    // Cambio de periodo sin "fin de periodo" explícito → el anterior se jugó entero
    if (period > 0) closeSegment(0);
    period = p;
    segStart = periodLengthMs(p, ctx);
    periodScore(p);
  };

  // --- Marcador, rachas y ventajas ---
  let us = 0;
  let them = 0;
  let runSide: Side | null = null;
  let runPts = 0;
  let leader: Side | null = null;

  for (const e of sorted) {
    enterPeriod(e.period);

    switch (e.type) {
      case 'period_start':
        segStart = e.clock_ms;
        continue;
      case 'jump_ball':
        continue;
      case 'period_end':
        closeSegment(e.clock_ms);
        segStart = null;
        continue;
      case 'lineup':
        // Un cambio con el reloj parado entre periodos (segStart null) solo cambia quién está
        if (segStart !== null) closeSegment(e.clock_ms);
        onCourt = lineupOf(e);
        continue;
      case 'timeout':
        stats.timeouts[e.team]++;
        continue;
      default:
        break;
    }

    // Jugada de estadística
    applyStat(stats[e.team], e);
    if (e.team === 'us' && e.player_id) applyStat(playerBox(e.player_id), e);
    if (e.team === 'them' && e.opp_number) applyStat(oppBox(e.opp_number), e);

    if (e.type === 'foul') {
      const fouls = stats.teamFouls[e.team];
      const p = Math.min(e.period, ctx.periods); // prórrogas = último periodo
      fouls[p] = (fouls[p] ?? 0) + 1;
    }

    if (isFieldGoal(e.type) && e.x != null && e.y != null) {
      stats.shots.push({
        team: e.team,
        playerId: e.player_id,
        oppNumber: e.opp_number,
        type: e.type,
        made: e.made === 1,
        x: e.x,
        y: e.y,
        period: e.period,
      });
    }

    const pts = eventPoints(e);
    if (pts > 0) {
      if (e.team === 'us') us += pts;
      else them += pts;
      periodScore(e.period)[e.team] += pts;

      // +/- y quintetos: se acredita a quienes están en pista
      if (onCourt.length > 0) {
        const sign = e.team === 'us' ? 1 : -1;
        onCourt.forEach((id) => (playerBox(id).pm += sign * pts));
        const l = lineupStats(onCourt);
        if (e.team === 'us') l.ptsFor += pts;
        else l.ptsAgainst += pts;
      }

      // Rachas
      if (runSide === e.team) runPts += pts;
      else {
        runSide = e.team;
        runPts = pts;
      }
      stats.biggestRun[e.team] = Math.max(stats.biggestRun[e.team], runPts);

      // Ventajas y cambios de líder
      const diff = us - them;
      stats.largestLead.us = Math.max(stats.largestLead.us, diff);
      stats.largestLead.them = Math.max(stats.largestLead.them, -diff);
      const nowLeader: Side | null = diff > 0 ? 'us' : diff < 0 ? 'them' : null;
      if (nowLeader && leader && nowLeader !== leader) stats.leadChanges++;
      if (nowLeader) leader = nowLeader;

      stats.scoreFlow.push({ period: e.period, clockMs: e.clock_ms, us, them });
    }
  }

  // Periodo final sin cerrar (partido en curso)
  if (segStart !== null) {
    const end = ctx.live && ctx.live.period === period ? ctx.live.clockMs : segStart;
    closeSegment(end);
  }

  stats.periodScores.sort((a, b) => a.period - b.period);
  stats.lineups = [...lineupMap.values()].sort((a, b) => b.secs - a.secs);
  return stats;
}

// --- Estadísticas avanzadas ---------------------------------------------------

export type Advanced = {
  possUs: number | null;
  possThem: number | null;
  ortg: number | null;
  drtg: number | null;
  net: number | null;
  efg: number | null;
  ts: number | null;
  oppEfg: number | null;
  orbPct: number | null;
  astTov: number | null;
};

/** Posesiones estimadas: TC intentados − rebotes ofensivos + pérdidas + 0,44 × TL intentados */
export function possessions(b: Box): number {
  return fga(b) - b.oreb + b.tov + 0.44 * b.fta;
}

/** Tiro efectivo: (TC anotados + 0,5 × triples anotados) / TC intentados */
export function efgPct(b: Box): number | null {
  return fga(b) > 0 ? Math.round(((fgm(b) + 0.5 * b.fg3m) / fga(b)) * 1000) / 10 : null;
}

/** True shooting: puntos / (2 × (TC intentados + 0,44 × TL intentados)) */
export function tsPct(b: Box): number | null {
  const d = 2 * (fga(b) + 0.44 * b.fta);
  return d > 0 ? Math.round((b.pts / d) * 1000) / 10 : null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Avanzadas de un equipo (normalmente "nosotros") a partir de su box y el del rival.
 * Devuelve null en lo que no se puede calcular con lo registrado.
 */
export function computeAdvanced(
  usBox: Box,
  themBox: Box,
  enabled: readonly StatKey[],
  opponentMode: OpponentMode,
): Advanced {
  const can = (k: Parameters<typeof isMetricAvailable>[0]) => isMetricAvailable(k, enabled, opponentMode);

  const possUs = can('posesiones') ? possessions(usBox) : null;
  const possThem = can('drtg') ? possessions(themBox) : null;
  const ortg = possUs && possUs > 0 ? round1((100 * usBox.pts) / possUs) : null;
  const drtg = possThem && possThem > 0 ? round1((100 * themBox.pts) / possThem) : null;
  const orbDen = usBox.oreb + themBox.dreb;

  return {
    possUs: possUs != null ? round1(possUs) : null,
    possThem: possThem != null ? round1(possThem) : null,
    ortg,
    drtg,
    net: ortg != null && drtg != null ? round1(ortg - drtg) : null,
    efg: can('efg_ts') ? efgPct(usBox) : null,
    ts: can('efg_ts') ? tsPct(usBox) : null,
    oppEfg: opponentMode !== 'marcador' ? efgPct(themBox) : null,
    orbPct: can('pct_reb_of') && orbDen > 0 ? round1((100 * usBox.oreb) / orbDen) : null,
    astTov: can('ast_tov') && usBox.tov > 0 ? Math.round((usBox.ast / usBox.tov) * 100) / 100 : null,
  };
}

/** Minutos "mm:ss" a partir de segundos */
export function formatMinutes(secs: number): string {
  const total = Math.round(secs);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
