import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { CurrentTeamProvider } from '@/context/CurrentTeam';
import { LockProvider } from '@/context/Lock';
import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/database';
import DesignSwitcher from '@/components/dev/DesignSwitcher';
import { COLORS, HEADER_OPTIONS, STATUS_BAR_STYLE } from '@/theme';

/**
 * Raíz de la app:
 * - SQLiteProvider abre la base de datos local y aplica las migraciones antes de pintar nada.
 * - CurrentTeamProvider recuerda el equipo con el que se está trabajando.
 * - LockProvider tapa la app con el PIN si el bloqueo está activado.
 * - Stack: pila de pantallas, sin cabecera por defecto (las que la necesitan la activan abajo).
 */
export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
      <CurrentTeamProvider>
        <LockProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: COLORS.background },
              animation: 'fade',
            }}
          >
            {/* Sin animación nativa: la pantalla hace su propia entrada (lateral desde la carga) */}
            <Stack.Screen name="equipos" options={{ animation: 'none' }} />
            <Stack.Screen name="(tabs)" options={{ animation: 'default' }} />
            <Stack.Screen name="equipo/nuevo" options={{ ...HEADER_OPTIONS, title: 'Nuevo equipo' }} />
            <Stack.Screen name="equipo/editar/[id]" options={{ ...HEADER_OPTIONS, title: 'Editar equipo' }} />
            <Stack.Screen name="equipo/temporadas" options={{ ...HEADER_OPTIONS, title: 'Temporadas' }} />
            <Stack.Screen name="equipo/temporada-nueva" options={{ ...HEADER_OPTIONS, title: 'Nueva temporada' }} />
            <Stack.Screen name="jugador/nuevo" options={{ ...HEADER_OPTIONS, title: 'Nuevo jugador' }} />
            <Stack.Screen name="jugador/[id]" options={{ ...HEADER_OPTIONS, title: 'Ficha del jugador' }} />
            <Stack.Screen name="jugador/editar/[id]" options={{ ...HEADER_OPTIONS, title: 'Editar jugador' }} />
            <Stack.Screen name="partido/preparar" options={{ ...HEADER_OPTIONS, title: 'Nuevo partido' }} />
            <Stack.Screen name="partido/directo/[id]" options={{ headerShown: false, gestureEnabled: false, animation: 'default' }} />
            <Stack.Screen name="partido/[id]" options={{ ...HEADER_OPTIONS, title: 'Resumen del partido' }} />
            <Stack.Screen name="partido/jugadas/[id]" options={{ ...HEADER_OPTIONS, title: 'Jugada a jugada' }} />
            <Stack.Screen name="partido/imagen/[id]" options={{ ...HEADER_OPTIONS, title: 'Imagen del resultado' }} />
            <Stack.Screen name="partido/video/[id]" options={{ ...HEADER_OPTIONS, title: 'Vídeo del partido' }} />
            <Stack.Screen name="comparar-temporadas" options={{ ...HEADER_OPTIONS, title: 'Comparar temporadas' }} />
            <Stack.Screen name="entrenamientos/index" options={{ ...HEADER_OPTIONS, title: 'Entrenamientos' }} />
            <Stack.Screen name="entrenamientos/ejercicios" options={{ ...HEADER_OPTIONS, title: 'Ejercicios' }} />
            <Stack.Screen name="entrenamientos/ejercicio/[id]" options={{ ...HEADER_OPTIONS, title: 'Ejercicio' }} />
            <Stack.Screen name="entrenamientos/nuevo" options={{ ...HEADER_OPTIONS, title: 'Planificar entrenamiento' }} />
            <Stack.Screen name="entrenamientos/[id]" options={{ ...HEADER_OPTIONS, title: 'Entrenamiento' }} />
            <Stack.Screen name="copia-seguridad" options={{ ...HEADER_OPTIONS, title: 'Copia de seguridad' }} />
            <Stack.Screen name="restaurar" options={{ ...HEADER_OPTIONS, title: 'Restaurar copia' }} />
            <Stack.Screen name="bloqueo" options={{ ...HEADER_OPTIONS, title: 'Bloqueo' }} />
            <Stack.Screen name="pin" options={{ ...HEADER_OPTIONS, title: 'PIN' }} />
            <Stack.Screen name="privacidad" options={{ ...HEADER_OPTIONS, title: 'Privacidad' }} />
            <Stack.Screen name="suscripcion" options={{ ...HEADER_OPTIONS, title: 'Suscripción' }} />
            <Stack.Screen name="proximamente" options={{ ...HEADER_OPTIONS, title: '' }} />
          </Stack>
          <StatusBar style={STATUS_BAR_STYLE} />
          {/* Solo en desarrollo: botón 🎨 para cambiar entre los diseños probados */}
          <DesignSwitcher />
        </LockProvider>
      </CurrentTeamProvider>
    </SQLiteProvider>
  );
}
