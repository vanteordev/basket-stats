/**
 * Filtrar ejercicios y planificar un entrenamiento según asistencia, duración, objetivos y material.
 * Lógica pura → __tests__/features-test.ts.
 */
import type { Topic } from '@/lib/stats/analysis';
import { DRILLS, type Drill, type Phase } from './drills';
import { canDoWithKit, type Kit } from './equipment';

export type DrillFilter = {
  /** Jugadores que hay en el entrenamiento */
  players?: number | null;
  topic?: Topic | null;
  /** Duración máxima del ejercicio */
  maxMinutes?: number | null;
  phase?: Phase | null;
  /** Material disponible (sin él, no se filtra por material) */
  kit?: Kit | null;
};

/** ¿Se puede hacer este ejercicio con tantos jugadores? */
export const fitsPlayers = (d: Drill, players: number) => players >= d.minPlayers && (d.maxPlayers == null || players <= d.maxPlayers);

export function filterDrills(f: DrillFilter, drills: readonly Drill[] = DRILLS): Drill[] {
  return drills.filter(
    (d) =>
      (!f.players || fitsPlayers(d, f.players)) &&
      (!f.topic || d.topics.includes(f.topic)) &&
      (!f.maxMinutes || d.minutes <= f.maxMinutes) &&
      (!f.phase || d.phase === f.phase) &&
      (!f.kit || canDoWithKit(d, f.kit)),
  );
}

/** Ejercicios recomendados para unos temas (los que más temas cubren primero) */
export function recommendDrills(topics: readonly Topic[], players: number | null = null, drills: readonly Drill[] = DRILLS, kit: Kit | null = null): Drill[] {
  const score = (d: Drill) => d.topics.filter((t) => topics.includes(t)).length;
  return drills
    .filter((d) => score(d) > 0 && (!players || fitsPlayers(d, players)) && (!kit || canDoWithKit(d, kit)))
    .sort((a, b) => score(b) - score(a) || a.minutes - b.minutes);
}

export type PlanItem = { drillId: string; minutes: number };

export type PlanInput = {
  attendance: number;
  durationMin: number;
  topics: readonly Topic[];
  /** Material disponible (sin él, se supone que hay de todo) */
  kit?: Kit | null;
  /** 0 = la propuesta de siempre; otro número = otra combinación ("Volver a proponer") */
  seed?: number;
};

/** Baraja estable a partir de una semilla (mulberry32). Con semilla 0 deja el orden tal cual. */
export function seededShuffle<T>(list: readonly T[], seed: number): T[] {
  const copy = [...list];
  if (!seed) return copy;
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Plan de entrenamiento:
 * 1. calentamiento en dos bloques, como propone la FBCV: uno de prevención (activación, fuerza,
 *    equilibrio, aterrizajes) y otro con balón (el más relacionado con los objetivos);
 * 2. parte principal, priorizando los objetivos;
 * 3. parte final (tiros libres si es un objetivo; si no, vuelta a la calma).
 * Solo con ejercicios posibles para la asistencia y el material, y sin pasarse de la duración.
 */
export function planSession(input: PlanInput, drills: readonly Drill[] = DRILLS): PlanItem[] {
  const { attendance, durationMin, topics, kit, seed = 0 } = input;
  const usable = seededShuffle(
    drills.filter((d) => fitsPlayers(d, attendance) && (!kit || canDoWithKit(d, kit))),
    seed,
  );
  const plan: PlanItem[] = [];
  let left = durationMin;
  const used = new Set<string>();

  const take = (d: Drill | undefined) => {
    if (!d || used.has(d.id) || d.minutes > left) return false;
    plan.push({ drillId: d.id, minutes: d.minutes });
    used.add(d.id);
    left -= d.minutes;
    return true;
  };
  const score = (d: Drill) => d.topics.filter((t) => topics.includes(t)).length;
  // sort es estable: a igual puntuación se respeta el orden (barajado si hay semilla)
  const byTopic = (list: Drill[]) => [...list].sort((a, b) => score(b) - score(a));

  // 1) Calentamiento: un bloque de prevención y otro con balón (≈15-20 % del tiempo)
  const warmups = usable.filter((d) => d.phase === 'calentamiento');
  take(byTopic(warmups.filter((d) => d.block === 'prevencion'))[0]);
  const ballWarmups = byTopic(warmups.filter((d) => d.block !== 'prevencion'));
  take(ballWarmups[0]);
  if (durationMin >= 105) take(ballWarmups[1]);

  // 2) Parte final reservada (se añade al final): tiros libres si es un objetivo, si no, la vuelta a la calma
  const finals = byTopic(usable.filter((d) => d.phase === 'final'));
  const finalDrill = finals[0];
  const reserve = finalDrill && finalDrill.minutes <= left ? finalDrill.minutes : 0;
  left -= reserve;

  // 3) Parte principal: primero los que cubren objetivos, después el resto para completar
  const mains = usable.filter((d) => d.phase === 'principal');
  for (const d of byTopic(mains.filter((m) => score(m) > 0))) take(d);
  for (const d of mains) take(d);

  left += reserve;
  if (finalDrill) take(finalDrill);
  return plan;
}

export const planMinutes = (plan: readonly PlanItem[]) => plan.reduce((s, p) => s + p.minutes, 0);
