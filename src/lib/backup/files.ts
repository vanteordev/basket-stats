/**
 * Copia de seguridad en el móvil: crear el archivo y compartirlo (expo-sharing), elegir un archivo
 * (expo-document-picker) y restaurarlo. Lo que se guarda y cómo se comprueba está en format.ts; las
 * tablas se leen y escriben en src/db/backup.ts.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Directory, File, Paths } from 'expo-file-system';
import { exportData, importData, listStoredImages } from '@/db/backup';
import { DATABASE_VERSION } from '@/db/database';
import { setSetting } from '@/db/teams';
import { imageRelPath } from '@/lib/imagePaths';
import { imageUri } from '@/lib/imageUri';
import { withLockPaused } from '@/lib/lock/pause';
import { backupFileName, buildBackup, parseBackup, type BackupFile, type ParseResult } from './format';

/** Crea el archivo de copia en la caché temporal y devuelve su ruta */
export async function createBackupFile(db: SQLiteDatabase, now = new Date()): Promise<{ uri: string; backup: BackupFile }> {
  const { tables, images: rels } = await exportData(db);
  const images: Record<string, string> = {};
  for (const rel of rels) {
    try {
      const file = new File(imageUri(rel)!);
      if (file.exists) images[rel] = await file.base64();
    } catch {
      // Imagen que ya no está en el móvil: la copia sigue adelante sin ella
    }
  }
  // Si una imagen no se pudo leer, el jugador/equipo queda sin foto en la copia
  for (const [table, col] of [['teams', 'logo_path'], ['players', 'photo_path']] as const) {
    for (const row of tables[table]) if (row[col] && !images[row[col] as string]) row[col] = null;
  }

  const backup = buildBackup(tables, images, DATABASE_VERSION, now);
  const file = new File(Paths.cache, backupFileName(now));
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(backup));
  return { uri: file.uri, backup };
}

/** "Crear copia ahora": crea el archivo, abre Compartir y apunta la fecha de la última copia */
export async function shareBackup(db: SQLiteDatabase): Promise<BackupFile> {
  const { uri, backup } = await createBackupFile(db);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartir no está disponible en este dispositivo');
  await withLockPaused(() =>
    Sharing.shareAsync(uri, { mimeType: 'application/octet-stream', UTI: 'public.data', dialogTitle: 'Guardar la copia de seguridad' }),
  );
  await setSetting(db, 'last_backup_at', backup.createdAt);
  await setSetting(db, 'backup_snooze_until', null);
  return backup;
}

export type PickResult = { status: 'canceled' } | ParseResult;

/** Abre el selector de archivos del móvil y comprueba el archivo elegido */
export async function pickBackupFile(): Promise<PickResult> {
  const result = await withLockPaused(() =>
    DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false }),
  );
  if (result.canceled || !result.assets?.[0]) return { status: 'canceled' };
  try {
    const text = await new File(result.assets[0].uri).text();
    return parseBackup(text, DATABASE_VERSION);
  } catch {
    return { ok: false, reason: 'corrupt' };
  }
}

/**
 * Sustituye TODOS los datos por los de la copia:
 * 1. escribe las imágenes de la copia (si falla aquí, los datos de antes siguen intactos);
 * 2. cambia los datos en una sola transacción;
 * 3. borra las imágenes de antes que ya no usa nadie.
 */
export async function restoreBackup(db: SQLiteDatabase, backup: BackupFile) {
  const before = await listStoredImages(db);

  const written = new Set<string>();
  for (const [rel, base64] of Object.entries(backup.images)) {
    if (!imageRelPath(rel)) continue; // solo imágenes de la app (evita rutas raras)
    const parts = rel.split('/');
    const dir = new Directory(Paths.document, ...parts.slice(0, -1));
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const file = new File(dir, parts[parts.length - 1]);
    if (!file.exists) file.create();
    await file.write(base64, { encoding: 'base64' });
    written.add(rel);
  }

  await importData(db, backup, (rel) => (written.has(rel) ? imageUri(rel) : null));

  for (const stored of before) {
    const rel = imageRelPath(stored);
    if (rel && written.has(rel)) continue;
    try {
      const f = new File(imageUri(stored)!);
      if (f.exists) f.delete();
    } catch {
      // ignorar: una imagen que no se puede borrar solo ocupa sitio
    }
  }
}
