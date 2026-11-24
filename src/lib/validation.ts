/**
 * Validaciones de formularios. Funciones puras → probadas en __tests__/validation-test.ts.
 */

/** Dorsal válido: 0, 00 o de 1 a 99 (sin ceros a la izquierda salvo el "00") */
export function isValidJerseyNumber(text: string): boolean {
  return /^(0|00|[1-9]\d?)$/.test(text.trim());
}

export type MeasureResult = { ok: true; value: number | null } | { ok: false };

/**
 * Medida opcional (altura en cm, peso en kg…): vacío → null; número entero dentro del rango → ese
 * número; cualquier otra cosa → error.
 */
export function parseMeasure(text: string, min: number, max: number): MeasureResult {
  const t = text.trim();
  if (!t) return { ok: true, value: null };
  if (!/^\d+$/.test(t)) return { ok: false };
  const value = Number(t);
  if (value < min || value > max) return { ok: false };
  return { ok: true, value };
}

/** PIN de bloqueo: exactamente 4 cifras */
export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}
