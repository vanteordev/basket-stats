/**
 * Temporadas ('2026/27'). Funciones puras → probadas en __tests__/seasons-test.ts.
 */

/** Formato de temporada: "2026/27" */
export const SEASON_PATTERN = /^(\d{4})\/(\d{2})$/;

/** Nombre de la temporada que empieza en `startYear`: 2026 → '2026/27', 2099 → '2099/00' */
export function seasonName(startYear: number): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')}`;
}

/**
 * Temporada actual según la fecha: a partir de julio ya cuenta la siguiente
 * (en julio/agosto se preparan las plantillas de la temporada que empieza en septiembre).
 */
export function currentSeason(date = new Date()) {
  const year = date.getFullYear();
  const startYear = date.getMonth() >= 6 ? year : year - 1; // getMonth(): 0 = enero, 6 = julio
  return { name: seasonName(startYear), startYear };
}

/**
 * Interpreta lo que escribe el usuario. Exige que el segundo año sea el siguiente al primero
 * ('2026/27' sí, '2026/29' no). null si no es válida.
 */
export function parseSeason(text: string): { name: string; startYear: number } | null {
  const m = SEASON_PATTERN.exec(text.trim());
  if (!m) return null;
  const startYear = Number(m[1]);
  if (seasonName(startYear) !== text.trim()) return null;
  return { name: text.trim(), startYear };
}

/** Temporada siguiente a la más reciente que existe (para "Nueva temporada") */
export function nextSeason(latestStartYear: number | null | undefined, date = new Date()) {
  if (latestStartYear == null) return currentSeason(date);
  return { name: seasonName(latestStartYear + 1), startYear: latestStartYear + 1 };
}
