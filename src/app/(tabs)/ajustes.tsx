import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { Row, Section } from '@/components/SettingsList';
import TabScreen from '@/components/TabScreen';
import { goToTeamSelection } from '@/components/TeamHeader';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { soon } from '@/lib/soon';
import { COLORS, SPACING } from '@/theme';

/** Pestaña Ajustes: equipo, temporadas, datos (copia), app (bloqueo, suscripción, privacidad). */
export default function Ajustes() {
  const { team, season } = useCurrentTeam();
  const version = Constants.expoConfig?.version ?? '';

  return (
    <TabScreen>
      <View style={styles.content}>
        <Section title="Equipo">
          <Row
            icon="create-outline"
            label="Editar este equipo"
            onPress={() => team && router.push({ pathname: '/equipo/editar/[id]', params: { id: team.id } })}
          />
          <Row
            icon="calendar-outline"
            label="Temporadas"
            value={season?.name}
            onPress={() => router.push('/equipo/temporadas')}
          />
          <Row icon="swap-horizontal" label="Cambiar, añadir o editar equipos" onPress={goToTeamSelection} />
        </Section>

        <Section title="Datos">
          <Row icon="cloud-upload-outline" label="Copia de seguridad" onPress={() => router.push('/copia-seguridad')} />
        </Section>

        <Section title="App">
          <Row icon="lock-closed-outline" label="Bloqueo con PIN / Face ID" onPress={() => router.push('/bloqueo')} />
          <Row icon="card-outline" label="Suscripción" onPress={() => router.push('/suscripcion')} />
          <Row icon="shield-checkmark-outline" label="Privacidad" onPress={() => router.push('/privacidad')} />
        </Section>

        <Section title="Ayuda">
          <Row icon="help-circle-outline" label="Ayuda y preguntas frecuentes" onPress={soon('Ayuda')} />
          <Row icon="mail-outline" label="Contactar / sugerencias" onPress={soon('Contacto')} />
          <Row icon="star-outline" label="Valorar la app" onPress={soon('Valorar la app')} />
          <Row icon="play-circle-outline" label="Ver otra vez la bienvenida" onPress={() => router.push({ pathname: '/bienvenida', params: { repaso: '1' } })} />
        </Section>

        <Text style={styles.version}>Basket Stats · versión {version} (en desarrollo)</Text>
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: SPACING.lg,
  },
  version: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});
