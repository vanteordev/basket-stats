/**
 * Utilidades para las pruebas de PANTALLAS: dibujan la pantalla real con la base de datos real
 * (sql.js) y el equipo actual, y permiten pulsar botones como lo haría el usuario.
 * Los mocks de módulos nativos están en cada archivo de prueba (jest.mock debe ir allí).
 */
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { CurrentTeamProvider } from '@/context/CurrentTeam';
import { LockProvider } from '@/context/Lock';
import type { TestDb } from './sqlite';

type Globals = {
  __testDb?: TestDb;
  __testParams?: Record<string, string>;
  __files?: Map<string, string>;
  __secureStore?: Map<string, string>;
};
const g = globalThis as unknown as Globals;

export const setTestDb = (db: TestDb) => {
  g.__testDb = db;
};
export const setTestParams = (params: Record<string, string>) => {
  g.__testParams = params;
};
export const getTestDb = () => g.__testDb!;
export const getTestParams = () => g.__testParams ?? {};

/** Archivos y llavero simulados (en memoria; ver jest.setup.tsx) */
export const testFiles = () => (g.__files ??= new Map());
export const testSecureStore = () => (g.__secureStore ??= new Map());
export const resetNativeMocks = () => {
  testFiles().clear();
  testSecureStore().clear();
};

/** Dibuja una pantalla dentro de los proveedores de la app: equipo actual y bloqueo */
export function renderScreen(ui: ReactElement) {
  return render(
    <CurrentTeamProvider>
      <LockProvider>{ui}</LockProvider>
    </CurrentTeamProvider>,
  );
}
