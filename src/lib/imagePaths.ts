/**
 * Rutas de las imágenes guardadas (escudos y fotos). Lógica pura → __tests__/backup-test.ts.
 *
 * La BD guarda la ruta COMPLETA del archivo (file:///…/Documents/images/players/<uuid>.jpg).
 * En iPhone la carpeta de la app puede cambiar de nombre al actualizarla o al restaurar el móvil
 * desde iCloud, y esa ruta dejaría de valer. Por eso, al mostrar o leer una imagen, se recalcula
 * a partir de la parte fija ("images/players/<uuid>.jpg") y la carpeta de documentos ACTUAL.
 */

const STORED_IMAGE = /(?:^|\/)(images\/(?:logos|players)\/[^/]+)$/;

/** "images/players/<uuid>.jpg" si es una imagen guardada por la app; null si no (temporal, vacía…) */
export function imageRelPath(stored: string | null | undefined): string | null {
  if (!stored) return null;
  return STORED_IMAGE.exec(stored)?.[1] ?? null;
}

/** Ruta válida hoy de una imagen guardada. Las que no son de la app (p. ej. temporales) no se tocan. */
export function resolveStoredImage(stored: string | null | undefined, documentUri: string): string | null {
  if (!stored) return null;
  const rel = imageRelPath(stored);
  if (!rel) return stored;
  return `${documentUri.replace(/\/+$/, '')}/${rel}`;
}
