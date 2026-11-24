/**
 * Reglas del partido (formato, convocatoria, quinteto). Funciones puras →
 * probadas en __tests__/matchRules-test.ts.
 */

/** Formato por defecto: 4 cuartos de 10 minutos y prórrogas de 5 (PROYECTO.md §2.3) */
export const DEFAULT_FORMAT = { periods: 4, periodMinutes: 10, overtimeMinutes: 5 };

/** Convocatoria habitual en competiciones FEB (más de 12 se permite, con aviso) */
export const MAX_SQUAD = 12;
export const STARTERS = 5;

export type LineupCheck = { errors: string[]; warnings: string[] };

/** Comprueba la convocatoria y el quinteto inicial antes de empezar el partido. */
export function validateLineup(squadIds: string[], starterIds: string[]): LineupCheck {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (squadIds.length < STARTERS) {
    errors.push(`Convoca al menos ${STARTERS} jugadores.`);
  } else if (squadIds.length > MAX_SQUAD) {
    warnings.push(`Has convocado ${squadIds.length} jugadores (lo habitual es un máximo de ${MAX_SQUAD}).`);
  }

  const squad = new Set(squadIds);
  if (starterIds.some((id) => !squad.has(id))) {
    errors.push('Hay jugadores en el quinteto que no están convocados.');
  }
  if (starterIds.length !== STARTERS) {
    errors.push(`Elige ${STARTERS} jugadores para el quinteto inicial (llevas ${starterIds.length}).`);
  }
  return { errors, warnings };
}

/** Formato legible: "4 × 10 min · prórroga 5 min" */
export function formatMatchFormat(f: { periods: number; periodMinutes: number; overtimeMinutes: number }) {
  return `${f.periods} × ${f.periodMinutes} min · prórroga ${f.overtimeMinutes} min`;
}

/** Número entero de un campo del formato dentro de un rango; null si no es válido */
export function parseFormatNumber(text: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const n = Number(text.trim());
  return n >= min && n <= max ? n : null;
}

export type Outcome = 'victoria' | 'derrota' | 'empate';

/** Resultado de un partido terminado; null si aún no tiene marcador */
export function matchOutcome(our: number | null, their: number | null): Outcome | null {
  if (our == null || their == null) return null;
  if (our > their) return 'victoria';
  if (our < their) return 'derrota';
  return 'empate';
}
