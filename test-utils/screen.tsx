/**
 * Utilidades para las pruebas de PANTALLAS: dibujan la pantalla real con la base de datos real
 * (sql.js) y el equipo actual, y permiten pulsar botones como lo haría el usuario.
 * Los mocks de módulos nativos están en cada archivo de prueba (jest.mock debe ir allí).
 */
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { CurrentTeamProvider } from '@/context/CurrentTeam';
import type { TestDb } from './sqlite';

type Globals = { __testDb?: TestDb; __testParams?: Record<string, string> };
const g = globalThis as unknown as Globals;

export const setTestDb = (db: TestDb) => {
  g.__testDb = db;
};
export const setTestParams = (params: Record<string, string>) => {
  g.__testParams = params;
};
export const getTestDb = () => g.__testDb!;
export const getTestParams = () => g.__testParams ?? {};

/** Dibuja una pantalla dentro del proveedor del equipo actual (que lee el último equipo usado) */
export function renderScreen(ui: ReactElement) {
  return render(<CurrentTeamProvider>{ui}</CurrentTeamProvider>);
}
