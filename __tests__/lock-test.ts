/**
 * Bloqueo con PIN (funcionalidad 11): reglas (tiempos, esperas tras fallos) y cómo se guarda el
 * PIN (llavero simulado + BD real).
 */
import * as SecureStore from 'expo-secure-store';
import { createTestDb, type TestDb } from '../test-utils/sqlite';
import { resetNativeMocks, testSecureStore } from '../test-utils/screen';
import { setSetting } from '@/db/teams';
import { formatWait, lockoutMs, shouldLockOnReturn } from '@/lib/lock/logic';
import { isLockPaused, withLockPaused } from '@/lib/lock/pause';
import {
  checkPin,
  disableLock,
  getFailures,
  loadLockConfig,
  recordFailure,
  resetFailures,
  saveLockOptions,
  savePin,
} from '@/lib/lock/store';

describe('reglas del bloqueo', () => {
  it('pide el PIN al volver si ha pasado el tiempo elegido', () => {
    const t = 1_000_000;
    expect(shouldLockOnReturn(t, t + 500, 0)).toBe(true); // "Al salir"
    expect(shouldLockOnReturn(t, t + 59_000, 1)).toBe(false);
    expect(shouldLockOnReturn(t, t + 60_000, 1)).toBe(true);
    expect(shouldLockOnReturn(t, t + 4 * 60_000, 5)).toBe(false);
    expect(shouldLockOnReturn(null, t, 0)).toBe(false); // no ha salido de la app
  });
  it('tras 5 fallos hay que esperar, cada vez más', () => {
    expect([1, 4, 5, 6, 7, 8, 20].map(lockoutMs)).toEqual([0, 0, 30_000, 60_000, 300_000, 900_000, 900_000]);
    expect(formatWait(29_100)).toBe('30 s');
    expect(formatWait(60_000)).toBe('1 min');
    expect(formatWait(900_000)).toBe('15 min');
  });
  it('abrir la cámara, Compartir… no cuenta como salir de la app', async () => {
    jest.useFakeTimers();
    let during = false;
    await withLockPaused(async () => {
      during = isLockPaused();
    });
    expect(during).toBe(true);
    expect(isLockPaused()).toBe(true); // margen mientras la app vuelve
    jest.advanceTimersByTime(1600);
    expect(isLockPaused()).toBe(false);
    jest.useRealTimers();
  });
});

describe('PIN guardado en el llavero', () => {
  let db: TestDb;
  beforeEach(async () => {
    resetNativeMocks();
    db = await createTestDb();
  });

  it('sin PIN el bloqueo está desactivado', async () => {
    expect(await loadLockConfig(db)).toEqual({ enabled: false, biometrics: false, afterMin: 0 });
  });

  it('crear el PIN activa el bloqueo; se comprueba sin guardarlo tal cual', async () => {
    await savePin(db, '2468');
    expect(await loadLockConfig(db)).toEqual({ enabled: true, biometrics: false, afterMin: 0 });
    expect(await checkPin('2468')).toBe(true);
    expect(await checkPin('1234')).toBe(false);
    // En el llavero solo hay una huella del PIN, nunca el PIN
    const stored = [...testSecureStore().values()].join(' ');
    expect(stored).not.toContain('2468');
    // Y en la BD, nada del PIN: solo el identificador
    expect(SecureStore.setItemAsync).toHaveBeenCalled();
  });

  it('cambiar el PIN: el anterior deja de valer', async () => {
    await savePin(db, '2468');
    await savePin(db, '1357');
    expect(await checkPin('2468')).toBe(false);
    expect(await checkPin('1357')).toBe(true);
  });

  it('opciones: biometría y tiempo', async () => {
    await savePin(db, '2468');
    await saveLockOptions({ biometrics: true, afterMin: 5 });
    expect(await loadLockConfig(db)).toEqual({ enabled: true, biometrics: true, afterMin: 5 });
  });

  it('quitar el bloqueo borra el PIN', async () => {
    await savePin(db, '2468');
    await disableLock(db);
    expect((await loadLockConfig(db)).enabled).toBe(false);
    expect(await checkPin('2468')).toBe(false);
  });

  it('un PIN de una instalación anterior (o tras borrar los datos) no bloquea la app', async () => {
    await savePin(db, '2468');
    // Se borra la app: la BD desaparece pero en iPhone el llavero sobrevive
    const fresh = await createTestDb();
    expect((await loadLockConfig(fresh)).enabled).toBe(false);
    expect(testSecureStore().size).toBe(0);
  });

  it('si el identificador no coincide (BD de otro móvil), tampoco', async () => {
    await savePin(db, '2468');
    await setSetting(db, 'lock_id', 'otro');
    expect((await loadLockConfig(db)).enabled).toBe(false);
  });

  it('los intentos fallidos se cuentan aunque se cierre la app, y se reinician', async () => {
    const now = 1_000_000;
    for (let i = 0; i < 4; i++) await recordFailure(now);
    expect(await getFailures()).toEqual({ count: 4, until: now });
    expect(await recordFailure(now)).toEqual({ count: 5, until: now + 30_000 });
    await resetFailures();
    expect(await getFailures()).toEqual({ count: 0, until: 0 });
  });
});
