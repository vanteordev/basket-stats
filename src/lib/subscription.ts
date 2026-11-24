import type { SQLiteDatabase } from 'expo-sqlite';
import { router } from 'expo-router';
import { getSetting, setSetting } from '@/db/teams';

/**
 * Suscripción SIMULADA (fase MVP de pantallas). Sustituir por StoreKit / Play Billing.
 * Guarda en ajustes la fecha en que se "empezó la prueba" para poder recorrer el flujo:
 * la primera vez que se pulsa "Nuevo partido" aparece el paywall.
 */
const KEY = 'dev_trial_started_at';

export async function getSimulatedTrial(db: SQLiteDatabase) {
  return getSetting(db, KEY);
}

export async function startSimulatedTrial(db: SQLiteDatabase) {
  await setSetting(db, KEY, new Date().toISOString());
}

export async function resetSimulatedTrial(db: SQLiteDatabase) {
  await setSetting(db, KEY, null);
}

/** "Nuevo partido": con suscripción → preparación; sin ella → paywall */
export async function goToNewMatch(db: SQLiteDatabase) {
  if (await getSimulatedTrial(db)) router.push('/partido/preparar');
  else router.push({ pathname: '/suscripcion', params: { paywall: '1' } });
}
