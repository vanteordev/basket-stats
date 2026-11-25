/**
 * Reglas del bloqueo con PIN (funcionalidad 11). Lógica pura → __tests__/lock-test.ts.
 */

export const PIN_LENGTH = 4;

/** "Bloquear cuando la app lleve en segundo plano…" (minutos) */
export const LOCK_AFTER_OPTIONS = [
  { value: '0', label: 'Al salir' },
  { value: '1', label: '1 min' },
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
] as const;

export type LockConfig = {
  enabled: boolean;
  /** Desbloquear con Face ID / huella además del PIN */
  biometrics: boolean;
  /** Minutos en segundo plano antes de volver a pedir el PIN (0 = siempre al volver) */
  afterMin: number;
};

export const LOCK_DISABLED: LockConfig = { enabled: false, biometrics: false, afterMin: 0 };

/** ¿Hay que pedir el PIN al volver a la app? */
export function shouldLockOnReturn(backgroundAt: number | null, now: number, afterMin: number): boolean {
  if (backgroundAt == null) return false;
  return now - backgroundAt >= afterMin * 60_000;
}

/** Intentos fallidos permitidos antes de tener que esperar */
export const FREE_ATTEMPTS = 5;
const WAITS_S = [30, 60, 300, 900];

/** Espera (ms) tras `failures` PIN incorrectos seguidos: 5 → 30 s, 6 → 1 min, 7 → 5 min, 8+ → 15 min */
export function lockoutMs(failures: number): number {
  if (failures < FREE_ATTEMPTS) return 0;
  return WAITS_S[Math.min(failures - FREE_ATTEMPTS, WAITS_S.length - 1)] * 1000;
}

/** "30 s" / "1 min" / "15 min" */
export function formatWait(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s} s`;
  return `${Math.ceil(s / 60)} min`;
}
