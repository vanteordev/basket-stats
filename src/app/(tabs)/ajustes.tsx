import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import TabScreen from '@/components/TabScreen';
import { goToTeamSelection } from '@/components/TeamHeader';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { COLORS, RADIUS, SPACING } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const soon = (titulo: string) => () =>
  router.push({ pathname: '/proximamente', params: { titulo } });

/** Pestaña Ajustes. De momento funcionan las opciones de equipos; el resto, próximamente. */
export default function Ajustes() {
  const { team } = useCurrentTeam();

  return (
    <TabScreen>
      <View style={styles.content}>
        <Section title="Equipo">
          <Row
            icon="create-outline"
            label="Editar este equipo"
            onPress={() =>
              team && router.push({ pathname: '/equipo/editar/[id]', params: { id: team.id } })
            }
          />
          <Row icon="swap-horizontal" label="Cambiar, añadir o editar equipos" onPress={goToTeamSelection} />
        </Section>

        <Section title="Datos">
          <Row icon="cloud-upload-outline" label="Copia de seguridad" onPress={soon('Copia de seguridad')} />
        </Section>

        <Section title="App">
          <Row icon="lock-closed-outline" label="Bloqueo con PIN / Face ID" onPress={soon('Bloqueo')} />
          <Row icon="card-outline" label="Suscripción" onPress={soon('Suscripción')} />
          <Row icon="shield-checkmark-outline" label="Privacidad" onPress={soon('Privacidad')} />
        </Section>
      </View>
    </TabScreen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Row({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: COLORS.surfacePressed }]}
    >
      <Ionicons name={icon} size={22} color={COLORS.primary} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: SPACING.lg,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sectionBody: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 56,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  rowLabel: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
