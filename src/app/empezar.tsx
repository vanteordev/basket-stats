import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import TeamBadge from '@/components/TeamBadge';
import { COLORS, MAX_CONTENT_WIDTH, RADIUS, SPACING } from '@/theme';

/**
 * Pantalla 3 — Elegir cómo empezar.
 * - Crear mi equipo → formulario de equipo (pantalla 4, pendiente)
 * - Restaurar una copia de seguridad → para quien cambia de móvil (pendiente)
 */
export default function Empezar() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <View style={styles.header}>
            <TeamBadge size={96} />
            <Text style={styles.title}>¿Cómo quieres empezar?</Text>
          </View>

          <OptionCard
            icon="➕"
            title="Crear mi equipo"
            description="Empieza desde cero: crea tu equipo y añade a tus jugadores."
            highlighted
            onPress={() =>
              router.push({ pathname: '/proximamente', params: { titulo: 'Crear equipo' } })
            }
          />

          <OptionCard
            icon="📂"
            title="Restaurar una copia de seguridad"
            description="¿Has cambiado de móvil? Recupera tus equipos, jugadores y partidos desde un archivo de copia."
            onPress={() =>
              router.push({ pathname: '/proximamente', params: { titulo: 'Restaurar copia' } })
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type OptionCardProps = {
  icon: string;
  title: string;
  description: string;
  highlighted?: boolean;
  onPress: () => void;
};

function OptionCard({ icon, title, description, highlighted, onPress }: OptionCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        highlighted && styles.cardHighlighted,
        pressed && { backgroundColor: COLORS.surfacePressed },
      ]}
    >
      <Text style={styles.cardIcon}>{icon}</Text>
      <View style={styles.cardTexts}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardDescription}>{description}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  content: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    gap: SPACING.md,
  },
  header: {
    alignItems: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  title: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  cardHighlighted: {
    borderColor: COLORS.primary,
  },
  cardIcon: {
    fontSize: 32,
  },
  cardTexts: {
    flex: 1,
    gap: SPACING.xs,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  cardDescription: {
    color: COLORS.textMuted,
    fontSize: 15,
    lineHeight: 21,
  },
  chevron: {
    color: COLORS.textMuted,
    fontSize: 32,
    fontWeight: '300',
  },
});
