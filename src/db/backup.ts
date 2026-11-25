import type { SQLiteDatabase } from 'expo-sqlite';
import { BACKUP_TABLES, DEVICE_SETTINGS, type BackupFile, type BackupTable, type Row } from '@/lib/backup/format';
import { imageRelPath } from '@/lib/imagePaths';
import { getSetting, setSetting } from './teams';

/** Columnas con rutas de imágenes (se guardan en relativo en la copia) */
const IMAGE_COLUMNS: Partial<Record<BackupTable, string>> = { teams: 'logo_path', players: 'photo_path' };

/**
 * Lee TODAS las tablas para la copia. Las rutas de imágenes salen en relativo
 * ("images/players/<uuid>.jpg"), y `images` dice qué imágenes hay que meter en el archivo.
 */
export async function exportData(db: SQLiteDatabase): Promise<{ tables: Record<BackupTable, Row[]>; images: string[] }> {
  const tables = {} as Record<BackupTable, Row[]>;
  const images = new Set<string>();
  for (const table of BACKUP_TABLES) {
    let rows = await db.getAllAsync<Row>(`SELECT * FROM ${table}`);
    if (table === 'settings') rows = rows.filter((r) => !DEVICE_SETTINGS.includes(String(r.key)));
    const col = IMAGE_COLUMNS[table];
    if (col) {
      rows = rows.map((r) => {
        const rel = imageRelPath(r[col] as string | null);
        if (rel) images.add(rel);
        return { ...r, [col]: rel };
      });
    }
    tables[table] = rows;
  }
  return { tables, images: [...images] };
}

/** Rutas (tal como están en la BD) de todas las imágenes guardadas */
export async function listStoredImages(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ p: string }>(
    `SELECT logo_path AS p FROM teams WHERE logo_path IS NOT NULL
     UNION SELECT photo_path AS p FROM players WHERE photo_path IS NOT NULL`,
  );
  return rows.map((r) => r.p);
}

/**
 * SUSTITUYE todos los datos por los de la copia, en una sola transacción (si algo falla, se quedan
 * los datos que había). Solo se insertan las columnas que existen en esta versión de la BD: una copia
 * de una versión anterior sirve (lo nuevo toma su valor por defecto).
 * `imagePath` convierte la ruta relativa de una imagen en la que se guarda en la BD (o null si esa
 * imagen no venía en la copia).
 * Se conserva el bloqueo de este móvil (lock_id) y la última copia pasa a ser la fecha de la copia.
 */
export async function importData(db: SQLiteDatabase, backup: BackupFile, imagePath: (rel: string) => string | null) {
  await db.withTransactionAsync(async () => {
    const lockId = await getSetting(db, 'lock_id');
    await db.runAsync('DELETE FROM teams'); // el resto cuelga del equipo (ON DELETE CASCADE)
    await db.runAsync('DELETE FROM settings');

    for (const table of BACKUP_TABLES) {
      const rows = backup.tables[table];
      if (!rows?.length) continue;
      const columns = new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`)).map((c) => c.name));
      const imageCol = IMAGE_COLUMNS[table];
      for (const row of rows) {
        if (table === 'settings' && DEVICE_SETTINGS.includes(String(row.key))) continue;
        const keys = Object.keys(row).filter((k) => columns.has(k));
        if (!keys.length) continue;
        const values = keys.map((k) => {
          const v = row[k];
          if (k === imageCol) return typeof v === 'string' && v ? imagePath(v) : null;
          return v === undefined ? null : (v as string | number | null);
        });
        await db.runAsync(
          `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
          values as (string | number | null)[],
        );
      }
    }

    await setSetting(db, 'lock_id', lockId);
    await setSetting(db, 'last_backup_at', backup.createdAt);
  });
}

/** Para el recordatorio: última copia, cuándo se creó el primer equipo, si está activado y si se pospuso */
export async function getBackupStatus(db: SQLiteDatabase) {
  const [lastBackupAt, reminder, snoozeUntil, first] = await Promise.all([
    getSetting(db, 'last_backup_at'),
    getSetting(db, 'backup_reminder'),
    getSetting(db, 'backup_snooze_until'),
    db.getFirstAsync<{ first: string | null }>('SELECT MIN(created_at) AS first FROM teams'),
  ]);
  return { lastBackupAt, enabled: reminder !== '0', snoozeUntil, firstDataAt: first?.first ?? null };
}
