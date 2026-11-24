import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/database';
import { COLORS, HEADER_OPTIONS } from '@/theme';

/**
 * Raíz de la app:
 * - SQLiteProvider abre la base de datos local y aplica las migraciones antes de pintar nada.
 * - Stack: pila de pantallas, sin cabecera por defecto (las que la necesitan la activan abajo).
 */
export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="equipo/nuevo" options={{ ...HEADER_OPTIONS, title: 'Nuevo equipo' }} />
        <Stack.Screen name="proximamente" options={{ ...HEADER_OPTIONS, title: '' }} />
      </Stack>
      <StatusBar style="light" />
    </SQLiteProvider>
  );
}
