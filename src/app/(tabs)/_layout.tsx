import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { COLORS } from '@/theme';

/**
 * Barra de pestañas inferior del equipo elegido: Inicio · Plantilla · Partidos · Estadísticas · Ajustes.
 *
 * Es la barra NATIVA del sistema (expo-router/native-tabs): en iOS 26 sale con el cristal líquido
 * ("Liquid Glass") y los símbolos SF; en Android, la barra de Material con sus iconos. Icono
 * relleno en la pestaña elegida (HIG → Tab bars) y el naranja de la app como color activo.
 */
export default function TabsLayout() {
  const { team } = useCurrentTeam();

  // Sin equipo elegido no tiene sentido estar aquí → volver a la elección de equipo
  if (!team) return <Redirect href="/equipos" />;

  return (
    <NativeTabs tintColor={COLORS.primary}>
      <NativeTabs.Trigger name="inicio">
        <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="plantilla">
        <NativeTabs.Trigger.Label>Plantilla</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} md="group" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="partidos">
        <NativeTabs.Trigger.Label>Partidos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'basketball', selected: 'basketball.fill' }} md="sports_basketball" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="estadisticas">
        <NativeTabs.Trigger.Label>Estadísticas</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }} md="bar_chart" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="ajustes">
        <NativeTabs.Trigger.Label>Ajustes</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
