import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import PrimaryButton from '@/components/PrimaryButton';
import TabScreen from '@/components/TabScreen';
import { COLORS, RADIUS, SPACING } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * Pestaña Inicio del equipo elegido.
 * - Botón grande "Nuevo partido" (lo más usado).
 * - Último partido (vacío hasta que existan partidos).
 * - Accesos rápidos al resto de secciones.
 */
export default function Inicio() {
  return (
    <TabScreen>
      <View style={styles.content}>
        <PrimaryButton
          label="🏀  Nuevo partido"
          onPress={() => router.push({ pathname: '/proximamente', params: { titulo: 'Nuevo partido' } })}
        />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Último partido</Text>
          <Text style={styles.cardEmpty}>Todavía no hay partidos. ¡Crea el primero!</Text>
        </View>

        <Text style={styles.sectionTitle}>Accesos rápidos</Text>
        <View style={styles.grid}>
          <QuickLink icon="people" label="Plantilla" href="/plantilla" />
          <QuickLink icon="basketball" label="Partidos" href="/partidos" />
          <QuickLink icon="stats-chart" label="Estadísticas" href="/estadisticas" />
          <QuickLink icon="settings" label="Ajustes" href="/ajustes" />
        </View>
      </View>
    </TabScreen>
  );
}

function QuickLink({ icon, label, href }: { icon: IconName; label: string; href: Href }) {
  return (
    <Pressable
      onPress={() => router.navigate(href)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.quick, pressed && { backgroundColor: COLORS.surfacePressed }]}
    >
      <Ionicons name={icon} size={28} color={COLORS.primary} />
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: SPACING.lg,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  cardTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  cardEmpty: {
    color: COLORS.text,
    fontSize: 16,
  },
  sectionTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  quick: {
    // 2 por fila con el hueco entre ellas
    width: '47.5%',
    flexGrow: 1,
    minHeight: 96,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  quickLabel: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
