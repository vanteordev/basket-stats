/**
 * Copia de seguridad (funcionalidad 10): formato del archivo, rutas de las fotos, recordatorio,
 * y el viaje completo con SQLite real (sql.js) y archivos en memoria:
 * crear la copia → borrar/cambiar los datos → restaurar → todo vuelve igual.
 */
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { createTestDb, type TestDb } from '../test-utils/sqlite';
import { playerInput, seedMatch, seedTeam } from '../test-utils/fixtures';
import { resetNativeMocks, testFiles } from '../test-utils/screen';
import { exportData, getBackupStatus } from '@/db/backup';
import { DATABASE_VERSION } from '@/db/database';
import { addEvent } from '@/db/events';
import { createPlayer, listRoster } from '@/db/players';
import { deleteAllData, getSetting, listTeams, setSetting } from '@/db/teams';
import { createTraining } from '@/db/trainings';
import { createBackupFile, pickBackupFile, restoreBackup, shareBackup } from '@/lib/backup/files';
import {
  BACKUP_REMINDER_DAYS,
  backupFileName,
  backupReminderDays,
  parseBackup,
  snoozeUntil,
  type BackupFile,
} from '@/lib/backup/format';
import { imageRelPath, resolveStoredImage } from '@/lib/imagePaths';

const OLD_IOS = 'file:///var/mobile/Containers/Data/Application/AAAA-OLD/Documents';
const NEW_IOS = 'file:///var/mobile/Containers/Data/Application/BBBB-NEW/Documents/';
const DAY = 24 * 60 * 60 * 1000;

describe('rutas de las fotos', () => {
  it('reconoce las imágenes guardadas por la app y su parte fija', () => {
    expect(imageRelPath(`${OLD_IOS}/images/players/abc.jpg`)).toBe('images/players/abc.jpg');
    expect(imageRelPath('file:///data/user/0/app/files/images/logos/x.jpg')).toBe('images/logos/x.jpg');
    expect(imageRelPath('images/players/abc.jpg')).toBe('images/players/abc.jpg');
    // Temporales (recién elegidas) o vacías: no son de la app
    expect(imageRelPath('file:///cache/ImageManipulator/tmp.jpg')).toBeNull();
    expect(imageRelPath(null)).toBeNull();
  });
  it('si la carpeta de la app cambia (actualización o iCloud en iPhone), la foto se sigue encontrando', () => {
    expect(resolveStoredImage(`${OLD_IOS}/images/players/abc.jpg`, NEW_IOS)).toBe(`${NEW_IOS}images/players/abc.jpg`);
    expect(resolveStoredImage('file:///cache/tmp.jpg', NEW_IOS)).toBe('file:///cache/tmp.jpg');
    expect(resolveStoredImage(null, NEW_IOS)).toBeNull();
  });
});

describe('archivo de copia', () => {
  it('nombre con la fecha y la extensión propia', () => {
    expect(backupFileName(new Date(2026, 10, 5))).toBe('BasketStats-copia-2026-11-05.basketstats');
  });
  it('rechaza archivos que no son copias, dañados o de una versión más nueva', () => {
    expect(parseBackup('hola', 3)).toEqual({ ok: false, reason: 'not_backup' });
    expect(parseBackup('{"format":"otra-app"}', 3)).toEqual({ ok: false, reason: 'not_backup' });
    expect(parseBackup('{"format":"basketstats-backup"}', 3)).toEqual({ ok: false, reason: 'corrupt' });
    expect(parseBackup('{"format":"basketstats-backup","formatVersion":1,"dbVersion":3,"tables":{}}', 3)).toEqual({
      ok: false,
      reason: 'corrupt',
    });
    expect(parseBackup('{"format":"basketstats-backup","formatVersion":1,"dbVersion":9,"tables":{"teams":[]}}', 3)).toEqual({
      ok: false,
      reason: 'too_new',
    });
    expect(parseBackup('{"format":"basketstats-backup","formatVersion":7,"dbVersion":3,"tables":{"teams":[]}}', 3)).toEqual({
      ok: false,
      reason: 'too_new',
    });
  });
  it('acepta una copia válida y calcula el resumen (también de versiones anteriores)', () => {
    const r = parseBackup(
      JSON.stringify({
        format: 'basketstats-backup',
        formatVersion: 1,
        dbVersion: 2,
        createdAt: '2026-11-01T10:00:00.000Z',
        tables: { teams: [{ id: 't', name: 'CB Uno' }], players: [{}, {}], matches: [{}] },
        images: { 'images/players/a.jpg': 'QQ==' },
      }),
      3,
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.backup.summary).toEqual({ teams: 1, players: 2, matches: 1, trainings: 0, images: 1, teamNames: ['CB Uno'] });
  });
});

describe('recordatorio de copia (15 días)', () => {
  const now = new Date('2026-11-25T12:00:00Z').getTime();
  const base = { enabled: true, snoozeUntil: null, now };
  it('avisa a partir de 15 días desde la última copia', () => {
    const at = (days: number) => new Date(now - days * DAY).toISOString();
    expect(backupReminderDays({ ...base, lastBackupAt: at(14), firstDataAt: at(100) })).toBeNull();
    expect(backupReminderDays({ ...base, lastBackupAt: at(BACKUP_REMINDER_DAYS), firstDataAt: at(100) })).toBe(15);
    expect(backupReminderDays({ ...base, lastBackupAt: at(40), firstDataAt: at(100) })).toBe(40);
  });
  it('si nunca se hizo copia, cuenta desde el primer equipo; sin datos no avisa', () => {
    expect(backupReminderDays({ ...base, lastBackupAt: null, firstDataAt: new Date(now - 3 * DAY).toISOString() })).toBeNull();
    expect(backupReminderDays({ ...base, lastBackupAt: null, firstDataAt: new Date(now - 20 * DAY).toISOString() })).toBe(20);
    expect(backupReminderDays({ ...base, lastBackupAt: null, firstDataAt: null })).toBeNull();
  });
  it('apagado o pospuesto ("Ahora no", 3 días) no avisa', () => {
    const old = new Date(now - 30 * DAY).toISOString();
    expect(backupReminderDays({ ...base, enabled: false, lastBackupAt: old, firstDataAt: old })).toBeNull();
    expect(backupReminderDays({ ...base, snoozeUntil: snoozeUntil(now - DAY), lastBackupAt: old, firstDataAt: old })).toBeNull();
    expect(backupReminderDays({ ...base, snoozeUntil: snoozeUntil(now - 4 * DAY), lastBackupAt: old, firstDataAt: old })).toBe(30);
  });
});

describe('copia y restauración con la BD real', () => {
  let db: TestDb;

  /** Equipo completo: partido con jugadas, entrenamiento, foto de jugador, escudo y ajustes */
  async function seedEverything() {
    const t = await seedMatch(db);
    await addEvent(db, t.matchId, { period: 1, clockMs: 590_000, team: 'us', type: 'fg2', playerId: t.players[0], made: true });
    await addEvent(db, t.matchId, { period: 1, clockMs: 580_000, team: 'them', type: 'fg3', made: true });
    await createTraining(db, t.teamId, { date: '2026-11-20', attendance: 9, durationMin: 90, plan: [], notes: 'Rebote' });
    const photo = `${OLD_IOS}/images/players/foto-ana.jpg`;
    await db.runAsync('UPDATE players SET photo_path = ? WHERE id = ?', [photo, t.players[0]]);
    await db.runAsync('UPDATE teams SET logo_path = ? WHERE id = ?', [`${OLD_IOS}/images/logos/escudo.jpg`, t.teamId]);
    testFiles().set('file:///docs/images/players/foto-ana.jpg', 'Rk9UTy1BTkE=');
    testFiles().set('file:///docs/images/logos/escudo.jpg', 'RVNDVURP');
    await setSetting(db, 'custom_stats', '["tiros"]');
    await setSetting(db, 'lock_id', 'pin-de-este-movil');
    await setSetting(db, 'dev_trial_started_at', '2026-11-01T00:00:00Z');
    return t;
  }

  const snapshot = async () => ({
    teams: db.count('teams'),
    seasons: db.count('seasons'),
    players: db.count('players'),
    season_players: db.count('season_players'),
    matches: db.count('matches'),
    match_players: db.count('match_players'),
    events: db.count('events'),
    trainings: db.count('trainings'),
    match: await db.getFirstAsync('SELECT opponent, our_score, their_score FROM matches'),
  });

  const readBackup = async (uri: string) => {
    const r = parseBackup(testFiles().get(uri)!, DATABASE_VERSION);
    if (!r.ok) throw new Error(r.reason);
    return r.backup;
  };

  beforeEach(async () => {
    resetNativeMocks();
    db = await createTestDb();
  });

  it('la copia lleva todas las tablas, las fotos y NO los ajustes de este móvil (PIN, prueba)', async () => {
    await seedEverything();
    const { tables, images } = await exportData(db);
    expect(tables.events).toHaveLength(2);
    expect(tables.trainings).toHaveLength(1);
    expect(images.sort()).toEqual(['images/logos/escudo.jpg', 'images/players/foto-ana.jpg']);
    // Rutas en relativo dentro de la copia
    expect(tables.players.find((p) => p.first_name === 'Ana')!.photo_path).toBe('images/players/foto-ana.jpg');
    const keys = tables.settings.map((s) => s.key);
    expect(keys).toContain('custom_stats');
    expect(keys).not.toContain('lock_id');
    expect(keys).not.toContain('dev_trial_started_at');
  });

  it('crear → borrar todo → restaurar: los datos y las fotos vuelven igual', async () => {
    await seedEverything();
    const before = await snapshot();
    const { uri, backup } = await createBackupFile(db, new Date('2026-11-25T10:00:00Z'));
    expect(uri).toBe('file:///cache/BasketStats-copia-2026-11-25.basketstats');
    expect(backup.summary).toMatchObject({ teams: 1, players: 8, matches: 1, trainings: 1, images: 2, teamNames: ['CB Pruebas'] });
    const fromFile = await readBackup(uri);
    expect(fromFile.images['images/players/foto-ana.jpg']).toBe('Rk9UTy1BTkE=');

    // Se pierde todo (móvil nuevo)
    await deleteAllData(db);
    testFiles().clear();
    expect(db.count('teams')).toBe(0);

    await restoreBackup(db, fromFile);
    expect(await snapshot()).toEqual(before);
    const ana = (await db.getFirstAsync<{ photo_path: string }>("SELECT photo_path FROM players WHERE first_name = 'Ana'"))!;
    expect(ana.photo_path).toBe('file:///docs/images/players/foto-ana.jpg');
    expect(testFiles().get('file:///docs/images/players/foto-ana.jpg')).toBe('Rk9UTy1BTkE=');
    expect(testFiles().get('file:///docs/images/logos/escudo.jpg')).toBe('RVNDVURP');
    expect(await getSetting(db, 'custom_stats')).toBe('["tiros"]');
    // La última copia pasa a ser la fecha de la copia restaurada
    expect(await getSetting(db, 'last_backup_at')).toBe('2026-11-25T10:00:00.000Z');
  });

  it('restaurar SUSTITUYE lo que había, conserva el PIN de este móvil y borra las fotos que sobran', async () => {
    await seedEverything();
    const { uri } = await createBackupFile(db);
    const backup = await readBackup(uri);

    // En este móvil hay otros datos (otro equipo con otra foto)
    await deleteAllData(db);
    await setSetting(db, 'lock_id', 'pin-de-este-movil');
    const other = await seedTeam(db, 'CD Otro');
    await createPlayer(db, other.teamId, other.seasonId, playerInput('Zoe', '99', { photoPath: 'file:///docs/images/players/zoe.jpg' }));
    testFiles().set('file:///docs/images/players/zoe.jpg', 'Wk9F');

    await restoreBackup(db, backup);
    expect((await listTeams(db)).map((t) => t.name)).toEqual(['CB Pruebas']);
    expect(await getSetting(db, 'lock_id')).toBe('pin-de-este-movil');
    expect(testFiles().has('file:///docs/images/players/zoe.jpg')).toBe(false);
    expect(testFiles().has('file:///docs/images/players/foto-ana.jpg')).toBe(true);
  });

  it('una copia de una versión anterior de la app se restaura (lo nuevo toma su valor por defecto)', async () => {
    const t = await seedTeam(db);
    const { uri } = await createBackupFile(db);
    const backup = await readBackup(uri);
    // Así sería una copia de la versión 2: sin jugadas y sin la columna "active" de la plantilla
    const old: BackupFile = {
      ...backup,
      dbVersion: 2,
      tables: {
        ...backup.tables,
        events: undefined,
        season_players: backup.tables.season_players!.map(({ active: _active, ...r }) => r),
      },
    };
    await deleteAllData(db);
    await restoreBackup(db, old);
    expect(await listRoster(db, t.seasonId)).toHaveLength(8);
  });

  it('si la restauración falla a medias, los datos de antes quedan intactos', async () => {
    await seedEverything();
    const { uri } = await createBackupFile(db);
    const broken = await readBackup(uri);
    broken.tables.matches = broken.tables.matches!.map((m) => ({ ...m, season_id: 'no-existe' }));
    const before = await snapshot();
    await expect(restoreBackup(db, broken)).rejects.toThrow();
    expect(await snapshot()).toEqual(before);
  });

  it('compartir la copia abre el menú Compartir y apunta la fecha (el recordatorio se reinicia)', async () => {
    await seedTeam(db);
    await setSetting(db, 'backup_snooze_until', '2099-01-01T00:00:00Z');
    await shareBackup(db);
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      expect.stringMatching(/\.basketstats$/),
      expect.objectContaining({ mimeType: 'application/octet-stream' }),
    );
    const status = await getBackupStatus(db);
    expect(status.lastBackupAt).not.toBeNull();
    expect(status.snoozeUntil).toBeNull();
    expect(status.firstDataAt).not.toBeNull();
  });

  it('elegir el archivo: cancelado, válido o un archivo que no es una copia', async () => {
    const pick = DocumentPicker.getDocumentAsync as jest.Mock;
    pick.mockResolvedValueOnce({ canceled: true, assets: null });
    expect(await pickBackupFile()).toEqual({ status: 'canceled' });

    await seedTeam(db);
    const { uri } = await createBackupFile(db);
    pick.mockResolvedValueOnce({ canceled: false, assets: [{ uri, name: 'copia.basketstats' }] });
    const ok = await pickBackupFile();
    expect('ok' in ok && ok.ok).toBe(true);

    testFiles().set('file:///cache/foto.jpg', 'no es json');
    pick.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///cache/foto.jpg', name: 'foto.jpg' }] });
    expect(await pickBackupFile()).toEqual({ ok: false, reason: 'not_backup' });
  });
});
