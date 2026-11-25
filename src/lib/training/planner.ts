/**
 * Filtrar ejercicios y planificar un entrenamiento según asistencia, duración y objetivos.
 * Lógica pura → __tests__/training-test.ts.
 */
import type { Topic } from '@/lib/stats/analysis';
import { DRILLS, type Drill, type Phase } from './drills';

export type DrillFilter = {
  /** Jugadores que hay en el entrenamiento */
  players?: number | null;
  topic?: Topic | null;
  /** Duración máxima del ejercicio */
  maxMinutes?: number | null;
  phase?: Phase | null;
};

/** ¿Se puede hacer este ejercicio con tantos jugadores? */
export const fitsPlayers = (d: Drill, players: number) => players >= d.minPlayers && (d.maxPlayers == null || players <= d.maxPlayers);

export function filterDrills(f: DrillFilter, drills: readonly Drill[] = DRILLS): Drill[] {
  return drills.filter(
    (d) =>
      (!f.players || fitsPlayers(d, f.players)) &&
      (!f.topic || d.topics.includes(f.topic)) &&
      (!f.maxMinutes || d.minutes <= f.maxMinutes) &&
      (!f.phase || d.phase === f.phase),
  );
}

/** Ejercicios recomendados para unos temas (los que más temas cubren primero) */
export function recommendDrills(topics: readonly Topic[], players: number | null = null, drills: readonly Drill[] = DRILLS): Drill[] {
  const score = (d: Drill) => d.topics.filter((t) => topics.includes(t)).length;
  return drills
    .filter((d) => score(d) > 0 && (!players || fitsPlayers(d, players)))
    .sort((a, b) => score(b) - score(a) || a.minutes - b.minutes);
}

export type PlanItem = { drillId: string; minutes: number };

export type PlanInput = {
  attendance: number;
  durationMin: number;
  topics: readonly Topic[];
};

/**
 * Plan de entrenamiento: calentamiento → parte principal (priorizando los objetivos) → parte final,
 * solo con ejercicios posibles para la asistencia, sin pasarse de la duración.
 */
export function planSession(input: PlanInput, drills: readonly Drill[] = DRILLS): PlanItem[] {
  const { attendance, durationMin, topics } = input;
  const usable = drills.filter((d) => fitsPlayers(d, attendance));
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
  const byTopic = (list: Drill[]) =>
    [...list].sort((a, b) => b.topics.filter((t) => topics.includes(t)).length - a.topics.filter((t) => topics.includes(t)).length);

  // 1) Calentamiento: el más relacionado con los objetivos (≈15 % del tiempo)
  const warmups = byTopic(usable.filter((d) => d.phase === 'calentamiento'));
  take(warmups[0]);
  if (durationMin >= 75) take(warmups[1]);

  // 2) Parte final reservada (se añade al final): tiros libres si es un objetivo, si no, la vuelta a la calma
  const finals = byTopic(usable.filter((d) => d.phase === 'final'));
  const finalDrill = finals[0];
  const reserve = finalDrill && finalDrill.minutes <= left ? finalDrill.minutes : 0;
  left -= reserve;

  // 3) Parte principal: primero los que cubren objetivos, después el resto para completar
  const mains = usable.filter((d) => d.phase === 'principal');
  for (const d of byTopic(mains.filter((m) => m.topics.some((t) => topics.includes(t))))) take(d);
  for (const d of mains) take(d);

  left += reserve;
  if (finalDrill) take(finalDrill);
  return plan;
}

export const planMinutes = (plan: readonly PlanItem[]) => plan.reduce((s, p) => s + p.minutes, 0);
