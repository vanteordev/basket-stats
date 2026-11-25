/**
 * Modelo de jugadas (play-by-play). Cada cosa que pasa en el partido es un evento.
 * Se guardan en la tabla `events` (src/db/events.ts). Lógica pura.
 */
import type { StatKey } from './catalog';

export type Side = 'us' | 'them';

/** Jugadas que suman estadística */
export type StatEventType =
  | 'fg2'
  | 'fg3'
  | 'ft'
  | 'reb_of'
  | 'reb_def'
  | 'ast'
  | 'tov'
  | 'stl'
  | 'blk'
  | 'foul'
  | 'foul_drawn'
  | 'timeout';

/**
 * Eventos de control: cambios (quinteto en pista), inicio/fin de periodo y salto inicial (team = quien
 * lo gana; desde el 2026-11-25 al marcarlo arranca el reloj).
 */
export type ControlEventType = 'lineup' | 'period_start' | 'period_end' | 'jump_ball';

export type EventType = StatEventType | ControlEventType;

export type GameEvent = {
  id: string;
  /** Orden de la jugada dentro del partido (real: permite insertar entre dos jugadas) */
  seq: number;
  period: number;
  /** Tiempo que QUEDA en el periodo cuando ocurre, en milisegundos */
  clock_ms: number;
  team: Side;
  /** Jugador propio (null en jugadas del rival o de equipo) */
  player_id: string | null;
  /** Dorsal del rival (modo "jugador a jugador") */
  opp_number: string | null;
  type: EventType;
  /** Tiros: 1 anotado, 0 fallado */
  made: number | null;
  /** Mapa de tiro: posición normalizada 0–1 en media cancha (x: banda a banda, y: desde la línea de fondo) */
  x: number | null;
  y: number | null;
  /** JSON adicional. lineup → {"onCourt": [ids]}; foul → {"foul": "tecnica" | "antideportiva", "bench"?: true} */
  extra: string | null;
  /** Hora real del dispositivo (ISO) → sincronizar con el vídeo */
  wall_time: string;
};

export const SHOT_POINTS: Record<'fg2' | 'fg3' | 'ft', number> = { fg2: 2, fg3: 3, ft: 1 };

export const isShot = (t: EventType): t is 'fg2' | 'fg3' | 'ft' => t === 'fg2' || t === 'fg3' || t === 'ft';
export const isFieldGoal = (t: EventType): t is 'fg2' | 'fg3' => t === 'fg2' || t === 'fg3';

/** Puntos que suma un evento (0 si no es una canasta) */
export function eventPoints(e: Pick<GameEvent, 'type' | 'made'>): number {
  return isShot(e.type) && e.made === 1 ? SHOT_POINTS[e.type] : 0;
}

/** Qué estadística del catálogo hace falta tener activa para registrar este evento */
export const EVENT_STAT: Record<StatEventType, StatKey> = {
  fg2: 'tiros',
  fg3: 'tiros',
  ft: 'tiros',
  reb_of: 'reb_of',
  reb_def: 'reb_def',
  ast: 'ast',
  tov: 'tov',
  stl: 'stl',
  blk: 'blk',
  foul: 'foul',
  foul_drawn: 'foul_drawn',
  timeout: 'timeouts',
};

/**
 * Tipo de falta (reglas FIBA): personal (la normal), técnica o antideportiva. Todas cuentan como
 * falta del jugador (5 = eliminado) y de equipo, salvo la técnica al banquillo (entrenador), que
 * no es de ningún jugador ni cuenta como falta de equipo.
 */
export type FoulKind = 'personal' | 'tecnica' | 'antideportiva';

function parseExtra(e: { extra?: string | null }): Record<string, unknown> {
  if (!e.extra) return {};
  try {
    const v = JSON.parse(e.extra) as unknown;
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function foulKind(e: { extra?: string | null }): FoulKind {
  const k = parseExtra(e).foul;
  return k === 'tecnica' || k === 'antideportiva' ? k : 'personal';
}

/** Técnica al banquillo (entrenador o acompañantes) */
export const isBenchFoul = (e: { extra?: string | null }) => parseExtra(e).bench === true;

/** Descripción corta de un evento: "Triple anotado", "Rebote defensivo"… */
export function eventLabel(e: Pick<GameEvent, 'type' | 'made'> & { extra?: string | null }): string {
  switch (e.type) {
    case 'fg2':
      return e.made ? 'Canasta de 2' : 'Tiro de 2 fallado';
    case 'fg3':
      return e.made ? 'Triple anotado' : 'Triple fallado';
    case 'ft':
      return e.made ? 'Tiro libre anotado' : 'Tiro libre fallado';
    case 'reb_of':
      return 'Rebote ofensivo';
    case 'reb_def':
      return 'Rebote defensivo';
    case 'ast':
      return 'Asistencia';
    case 'tov':
      return 'Pérdida';
    case 'stl':
      return 'Recuperación';
    case 'blk':
      return 'Tapón';
    case 'foul': {
      const kind = foulKind(e);
      if (isBenchFoul(e)) return 'Falta técnica al banquillo';
      return kind === 'tecnica' ? 'Falta técnica' : kind === 'antideportiva' ? 'Falta antideportiva' : 'Falta';
    }
    case 'foul_drawn':
      return 'Falta recibida';
    case 'timeout':
      return 'Tiempo muerto';
    case 'lineup':
      return 'Cambio';
    case 'period_start':
      return 'Empieza el periodo';
    case 'period_end':
      return 'Fin del periodo';
    case 'jump_ball':
      return 'Salto inicial ganado';
  }
}

/** Jugadores en pista de un evento de cambio */
export function lineupOf(e: Pick<GameEvent, 'extra'>): string[] {
  if (!e.extra) return [];
  try {
    const parsed = JSON.parse(e.extra) as { onCourt?: string[] };
    return Array.isArray(parsed.onCourt) ? parsed.onCourt : [];
  } catch {
    return [];
  }
}

/** Formato del reloj: 605000 → "10:05", 9500 → "0:09.5" (último minuto con décimas) */
export function formatClock(ms: number): string {
  const safe = Math.max(0, ms);
  if (safe < 60_000) {
    const s = Math.floor(safe / 1000);
    const tenths = Math.floor((safe % 1000) / 100);
    return `0:${String(s).padStart(2, '0')}.${tenths}`;
  }
  const totalSec = Math.ceil(safe / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Nombre del periodo: 1–4 → "1C".."4C"; prórrogas → "PR1", "PR2"… */
export function periodLabel(period: number, regularPeriods: number): string {
  if (period <= regularPeriods) return regularPeriods === 4 ? `${period}C` : `P${period}`;
  return `PR${period - regularPeriods}`;
}

/** Nombre largo: "1er cuarto", "Prórroga 2" */
export function periodName(period: number, regularPeriods: number): string {
  if (period > regularPeriods) return `Prórroga ${period - regularPeriods}`;
  if (regularPeriods === 4) return `${period}º cuarto`;
  if (regularPeriods === 2) return `${period}ª parte`;
  return `Periodo ${period}`;
}
