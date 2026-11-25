import { Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import { imageUri } from './imageUri';
import { withLockPaused } from './lock/pause';

/**
 * Tamaño máximo (lado mayor) de las imágenes guardadas. Escudos y fotos de jugador se ven
 * pequeños, y las imágenes ligeras son clave para que la copia de seguridad automática de
 * Android (límite ~25 MB) quepa con toda la plantilla.
 */
const MAX_SIZE = 512;
const JPEG_QUALITY = 0.7;

export type PickSource = 'camera' | 'library';

export type PickResult =
  | { status: 'ok'; uri: string } // imagen ya recortada y comprimida (en caché temporal)
  | { status: 'canceled' }
  | { status: 'denied' }; // el usuario negó el permiso

/**
 * Abre la cámara o la galería, deja recortar en cuadrado y devuelve la imagen reducida.
 * - iOS: el recorte siempre es cuadrado.
 * - Android: se fuerza proporción 1:1 con `aspect`.
 * - Galería: no necesita permiso en ninguna de las dos plataformas (selector del sistema).
 * - Cámara: pide permiso la primera vez.
 */
export async function pickSquareImage(source: PickSource): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  };

  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { status: 'denied' };
    result = await withLockPaused(() => ImagePicker.launchCameraAsync(options));
  } else {
    result = await withLockPaused(() => ImagePicker.launchImageLibraryAsync(options));
  }

  if (result.canceled || !result.assets?.[0]) return { status: 'canceled' };
  const asset = result.assets[0];

  // Reducir y comprimir (se guarda en la caché temporal)
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width > MAX_SIZE || asset.height > MAX_SIZE) {
    context.resize(asset.width >= asset.height ? { width: MAX_SIZE, height: null } : { width: null, height: MAX_SIZE });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return { status: 'ok', uri: saved.uri };
}

/**
 * Copia una imagen temporal a la carpeta permanente de la app (la caché puede borrarla el sistema).
 * Devuelve la nueva ruta, que es la que se guarda en la base de datos.
 */
export async function persistImage(tempUri: string, folder: 'logos' | 'players'): Promise<string> {
  const dir = new Directory(Paths.document, 'images', folder);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const target = new File(dir, `${Crypto.randomUUID()}.jpg`);
  await new File(tempUri).copy(target);
  return target.uri;
}

/** Borra una imagen guardada (si existe). No falla si ya no está. */
export function deleteImage(uri: string | null | undefined) {
  if (!uri) return;
  try {
    const file = new File(imageUri(uri)!);
    if (file.exists) file.delete();
  } catch {
    // Ignorar: borrar una imagen que no está no es un error para el usuario
  }
}

/** Borra la carpeta con todas las imágenes guardadas (escudos y fotos). Para "Borrar todos los datos". */
export function deleteAllImages() {
  try {
    const dir = new Directory(Paths.document, 'images');
    if (dir.exists) dir.delete();
  } catch (e) {
    console.warn('[images] No se pudo borrar la carpeta de imágenes', e);
  }
}

/** Abre los ajustes de la app en el sistema (para conceder un permiso denegado). */
export function openAppSettings() {
  Linking.openSettings();
}
