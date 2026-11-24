/**
 * Fechas y horas. Funciones puras (sin React ni Expo) → probadas en __tests__/dates-test.ts.
 *
 * Convención: en la base de datos las fechas se guardan como texto ISO 'aaaa-mm-dd'
 * (se ordenan bien y no dependen de la zona horaria); en pantalla se muestran 'dd/mm/aaaa'.
 */

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

const pad = (n: number) => String(n).padStart(2, '0');

/** 'dd/mm/aaaa' (admite d/m/aaaa) → 'aaaa-mm-dd'. null si no es una fecha real. */
export function parseDisplayDate(text: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) return null;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > daysInMonth) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** 'aaaa-mm-dd' → 'dd/mm/aaaa' ('' si no hay fecha) */
export function formatDisplayDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Fecha local de hoy (o de `date`) en formato ISO 'aaaa-mm-dd' */
export function toIsoDate(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 'aaaa-mm-dd' → 'sáb 29/11/2026' */
export function formatMatchDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${formatDisplayDate(iso)}`;
}

/** Edad cumplida en `today` a partir de la fecha de nacimiento ISO. null si no hay fecha. */
export function ageOn(birthIso: string | null | undefined, today = new Date()): number | null {
  if (!birthIso) return null;
  const [y, m, d] = birthIso.split('-').map(Number);
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) age--;
  return age >= 0 ? age : null;
}

/** Hora 'hh:mm' válida (0:00 – 23:59) */
export function isValidTime(text: string): boolean {
  return /^([01]?\d|2[0-3]):[0-5]\d$/.test(text.trim());
}

/**
 * Máscara para escribir fechas con el teclado numérico (que no tiene '/'):
 * '2911' → '29/11', '29112026' → '29/11/2026'.
 */
export function maskDateInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Máscara para horas: '1830' → '18:30' */
export function maskTimeInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}
