/**
 * Material de entrenamiento: qué tiene el equipo (conos, picas, fitball…) y cuántos balones, para
 * proponer solo ejercicios que se pueden hacer. Lógica pura → __tests__/training-test.ts.
 *
 * Se dan por hechos la pista, las canastas y al menos unos pocos balones. El resto del material
 * sale de lo que recomiendan las fuentes consultadas (SHRED Basketball, Basket-Up, FIFA 11+, FBCV;
 * PROYECTO.md §4.1.4) y de lo habitual en un pabellón de formación.
 */

export type Equipment =
  | 'conos'
  | 'picas'
  | 'vallas'
  | 'aros'
  | 'escalera'
  | 'fitball'
  | 'equilibrio'
  | 'gomas'
  | 'medicinal'
  | 'tenis';

export const EQUIPMENT: readonly { value: Equipment; label: string }[] = [
  { value: 'conos', label: 'Conos' },
  { value: 'picas', label: 'Picas' },
  { value: 'vallas', label: 'Vallas bajas' },
  { value: 'aros', label: 'Aros' },
  { value: 'escalera', label: 'Escalera de coordinación' },
  { value: 'fitball', label: 'Fitball' },
  { value: 'equilibrio', label: 'Disco de equilibrio o BOSU' },
  { value: 'gomas', label: 'Gomas elásticas' },
  { value: 'medicinal', label: 'Balón medicinal' },
  { value: 'tenis', label: 'Pelotas de tenis' },
];

export const equipmentLabel = (e: Equipment) => EQUIPMENT.find((x) => x.value === e)?.label ?? e;

/**
 * Balones que pide un ejercicio (o que tiene el equipo), de menos a más.
 * none = ninguno · few = unos pocos · pair = uno cada dos · each = uno por jugador.
 */
export type BallNeed = 'none' | 'few' | 'pair' | 'each';

const BALL_RANK: Record<BallNeed, number> = { none: 0, few: 1, pair: 2, each: 3 };

/** Opciones de "Balones" para el entrenador (lo que tiene) */
export const BALL_OPTIONS = [
  { value: 'each', label: 'Uno por jugador' },
  { value: 'pair', label: 'Uno cada dos' },
  { value: 'few', label: 'Pocos' },
] as const;

export const BALL_NEED_TEXT: Record<BallNeed, string> = {
  none: 'Sin balón',
  few: 'Pocos balones',
  pair: 'Un balón cada dos',
  each: 'Un balón por jugador',
};

/**
 * Requisito de material de un ejercicio: cada elemento hace falta; si es una lista, vale
 * cualquiera de ellos (p. ej. picas o vallas).
 */
export type EquipmentNeed = Equipment | readonly Equipment[];

export const needLabel = (n: EquipmentNeed) => (typeof n === 'string' ? equipmentLabel(n) : n.map(equipmentLabel).join(' o '));

/** Lo que tiene el equipo para entrenar */
export type Kit = { items: readonly Equipment[]; balls: Exclude<BallNeed, 'none'> };

/** Por defecto se supone que hay de todo: el entrenador quita lo que no tiene */
export const FULL_KIT: Kit = { items: EQUIPMENT.map((e) => e.value), balls: 'each' };

/** ¿Se puede hacer con este material? */
export function canDoWithKit(need: { equipment?: readonly EquipmentNeed[]; balls?: BallNeed }, kit: Kit): boolean {
  if (BALL_RANK[need.balls ?? 'few'] > BALL_RANK[kit.balls]) return false;
  return (need.equipment ?? []).every((n) => (typeof n === 'string' ? kit.items.includes(n) : n.some((e) => kit.items.includes(e))));
}

/** Lee el material guardado (JSON en ajustes). Si no hay nada o está roto, el material completo. */
export function parseKit(json: string | null): Kit {
  if (!json) return FULL_KIT;
  try {
    const raw = JSON.parse(json) as Partial<Kit>;
    const items = Array.isArray(raw.items) ? raw.items.filter((i): i is Equipment => EQUIPMENT.some((e) => e.value === i)) : FULL_KIT.items;
    const balls = raw.balls === 'each' || raw.balls === 'pair' || raw.balls === 'few' ? raw.balls : 'each';
    return { items, balls };
  } catch {
    return FULL_KIT;
  }
}

/** Resumen corto: "Uno por jugador · Conos, Picas" */
export function kitSummary(kit: Kit): string {
  const balls = BALL_OPTIONS.find((b) => b.value === kit.balls)?.label ?? '';
  const items = kit.items.length === EQUIPMENT.length ? 'todo el material' : kit.items.length === 0 ? 'sin material' : kit.items.map(equipmentLabel).join(', ');
  return `Balones: ${balls.toLowerCase()} · ${items}`;
}
