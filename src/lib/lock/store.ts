/**
 * Bloqueo con PIN (funcionalidad 11): dónde se guarda y cómo se comprueba.
 *
 * - El PIN NUNCA se guarda tal cual: se guarda su huella (SHA-256 con una "sal" aleatoria) en el
 *   llavero cifrado del móvil (expo-secure-store: Keychain en iOS, Keystore en Android).
 * - Opciones (biometría, tiempo) y los intentos fallidos también van al llavero.
 * - En la BD solo hay un identificador (`lock_id`) que tiene que coincidir con el del llavero. Así,
 *   si se borra la app y se vuelve a instalar (en iPhone el llavero sobrevive), un PIN antiguo no
 *   bloquea una app vacía: sin `lock_id` en la BD el bloqueo está desactivado.
 * - El PIN no viaja en la copia de seguridad (es de cada móvil).
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { getSetting, setSetting } from '@/db/teams';
import { LOCK_DISABLED, lockoutMs, type LockConfig } from './logic';
import { withLockPaused } from './pause';

const PIN_KEY = 'basketstats.lock.pin';
const OPTIONS_KEY = 'basketstats.lock.options';
const FAILS_KEY = 'basketstats.lock.fails';

type StoredPin = { hash: string; salt: string; id: string };
type StoredOptions = { biometrics: boolean; afterMin: number };
export type Failures = { count: number; until: number };

const hashPin = (pin: string, salt: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function clearLockKeys() {
  await Promise.all([PIN_KEY, OPTIONS_KEY, FAILS_KEY].map((k) => SecureStore.deleteItemAsync(k).catch(() => {})));
}

/** Configuración actual del bloqueo de ESTE móvil */
export async function loadLockConfig(db: SQLiteDatabase): Promise<LockConfig> {
  const [pin, lockId] = await Promise.all([readJson<StoredPin>(PIN_KEY), getSetting(db, 'lock_id')]);
  if (!pin || !lockId || pin.id !== lockId) {
    // PIN de una instalación anterior (o datos borrados): no vale
    if (pin) await clearLockKeys();
    if (lockId) await setSetting(db, 'lock_id', null);
    return LOCK_DISABLED;
  }
  const options = (await readJson<StoredOptions>(OPTIONS_KEY)) ?? { biometrics: false, afterMin: 0 };
  return { enabled: true, biometrics: !!options.biometrics, afterMin: Number(options.afterMin) || 0 };
}

/** Crea o cambia el PIN (activa el bloqueo) */
export async function savePin(db: SQLiteDatabase, pin: string) {
  const id = (await getSetting(db, 'lock_id')) ?? Crypto.randomUUID();
  const salt = Crypto.randomUUID();
  const stored: StoredPin = { hash: await hashPin(pin, salt), salt, id };
  await SecureStore.setItemAsync(PIN_KEY, JSON.stringify(stored));
  await setSetting(db, 'lock_id', id);
  await resetFailures();
}

export async function checkPin(pin: string): Promise<boolean> {
  const stored = await readJson<StoredPin>(PIN_KEY);
  if (!stored) return false;
  return (await hashPin(pin, stored.salt)) === stored.hash;
}

/** Quita el bloqueo (borra el PIN) */
export async function disableLock(db: SQLiteDatabase) {
  await clearLockKeys();
  await setSetting(db, 'lock_id', null);
}

export async function saveLockOptions(options: StoredOptions) {
  await SecureStore.setItemAsync(OPTIONS_KEY, JSON.stringify(options));
}

// --- Intentos fallidos (sobreviven a cerrar la app) ---------------------------

export async function getFailures(): Promise<Failures> {
  return (await readJson<Failures>(FAILS_KEY)) ?? { count: 0, until: 0 };
}

export async function recordFailure(now = Date.now()): Promise<Failures> {
  const prev = await getFailures();
  const count = prev.count + 1;
  const next = { count, until: now + lockoutMs(count) };
  await SecureStore.setItemAsync(FAILS_KEY, JSON.stringify(next));
  return next;
}

export async function resetFailures() {
  await SecureStore.deleteItemAsync(FAILS_KEY).catch(() => {});
}

// --- Biometría y código del móvil ---------------------------------------------

export type BiometricSupport = { available: boolean; kind: 'face' | 'fingerprint' | 'other' };

/** ¿Tiene el móvil Face ID / huella configurados? */
export async function biometricSupport(): Promise<BiometricSupport> {
  try {
    const [hardware, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const kind = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
      ? 'face'
      : types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
        ? 'fingerprint'
        : 'other';
    return { available: hardware && enrolled, kind };
  } catch {
    return { available: false, kind: 'other' };
  }
}

/** ¿Tiene el móvil algún bloqueo propio (código, patrón, huella…)? */
export async function deviceHasSecurity(): Promise<boolean> {
  try {
    return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

/**
 * Pide Face ID / huella. Con `deviceCode` también acepta el código de desbloqueo del móvil
 * (es lo que se usa si se olvida el PIN).
 */
export async function authenticate(promptMessage: string, deviceCode: boolean): Promise<boolean> {
  try {
    const r = await withLockPaused(() =>
      LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel: 'Cancelar',
        disableDeviceFallback: !deviceCode,
        fallbackLabel: deviceCode ? undefined : '',
      }),
    );
    return r.success;
  } catch {
    return false;
  }
}
