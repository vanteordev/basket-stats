/**
 * Utilidades de texto. Funciones puras → probadas en __tests__/text-test.ts.
 */

/** Normaliza para comparar: sin espacios sobrantes, sin mayúsculas y sin tildes */
export function normalizeForCompare(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** Iniciales para el escudo genérico: "Club Baloncesto Alcalá" → "CBA" (máx. 3). */
export function teamInitials(name: string): string | null {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) return null;
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

type NameParts = { first_name: string; last_name: string | null; nickname: string | null };

/** Nombre completo: "Juan García" */
export function playerFullName(p: NameParts): string {
  return [p.first_name, p.last_name].filter(Boolean).join(' ').trim();
}

/** Nombre corto para listas y partido: el apodo si lo tiene; si no, "Juan G." */
export function playerShortName(p: NameParts): string {
  if (p.nickname?.trim()) return p.nickname.trim();
  const last = p.last_name?.trim();
  return last ? `${p.first_name.trim()} ${last[0].toUpperCase()}.` : p.first_name.trim();
}
