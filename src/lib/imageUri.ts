import { Paths } from 'expo-file-system';
import { resolveStoredImage } from './imagePaths';

/** Ruta válida hoy de una imagen guardada en la BD (ver imagePaths.ts) */
export function imageUri(stored: string | null | undefined): string | null {
  return resolveStoredImage(stored, Paths.document.uri);
}
