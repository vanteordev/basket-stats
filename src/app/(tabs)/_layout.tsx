import type { ColorValue } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { APPLE_UI, COLORS, MODERN } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const tabIcon = (name: IconName, focusedName: IconName) => {
  const TabIcon = ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => (
    <Ionicons name={focused ? focusedName : name} size={size} color={color as string} />
  );
  TabIcon.displayName = `TabIcon(${name})`;
  return TabIcon;
};

/**
 * Barra de pestañas inferior del equipo elegido:
 * Inicio · Plantilla · Partidos · Estadísticas · Ajustes
 */
export default function TabsLayout() {
  const { team } = useCurrentTeam();

  // Sin equipo elegido no tiene sentido estar aquí → volver a la elección de equipo
  if (!team) return <Redirect href="/equipos" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        // Apple (HIG → Tab bars): monocroma, icono relleno en la pestaña elegida, etiqueta Caption 2
        tabBarInactiveTintColor: APPLE_UI ? '#8E8E93' : COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: MODERN ? COLORS.surface : COLORS.background,
          borderTopColor: COLORS.border,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: MODERN ? '500' : '600' },
        sceneStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Tabs.Screen
        name="inicio"
        options={{ title: 'Inicio', tabBarIcon: tabIcon('home-outline', 'home') }}
      />
      <Tabs.Screen
        name="plantilla"
        options={{ title: 'Plantilla', tabBarIcon: tabIcon('people-outline', 'people') }}
      />
      <Tabs.Screen
        name="partidos"
        options={{ title: 'Partidos', tabBarIcon: tabIcon('basketball-outline', 'basketball') }}
      />
      <Tabs.Screen
        name="estadisticas"
        options={{ title: 'Estadísticas', tabBarIcon: tabIcon('stats-chart-outline', 'stats-chart') }}
      />
      <Tabs.Screen
        name="ajustes"
        options={{ title: 'Ajustes', tabBarIcon: tabIcon('settings-outline', 'settings') }}
      />
    </Tabs>
  );
}
