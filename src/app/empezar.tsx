import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import TeamBadge from '@/components/TeamBadge';
import { COLORS, createStyles, MAX_CONTENT_WIDTH, RADIUS, SPACING } from '@/theme';

/**
 * Pantalla 3 — Elegir cómo empezar.
 * Solo aparece mientras no haya ningún equipo en el dispositivo (primer uso).
 * - Crear mi equipo → formulario de equipo (pantalla 4)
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
            icon="add-circle-outline"
            title="Crear mi equipo"
            description="Empieza desde cero: crea tu equipo y añade a tus jugadores."
            highlighted
            onPress={() => router.push('/equipo/nuevo')}
          />

          <OptionCard
            icon="folder-open-outline"
            title="Restaurar una copia de seguridad"
            description="¿Has cambiado de móvil? Recupera tus equipos, jugadores y partidos desde un archivo de copia."
            onPress={() => router.push('/restaurar')}
          />

          <Text style={styles.legal}>
            Al continuar aceptas las{' '}
            <Text style={styles.legalLink} accessibilityRole="link" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'condiciones' } })}>
              Condiciones de uso
            </Text>{' '}
            y la{' '}
            <Text style={styles.legalLink} accessibilityRole="link" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacidad' } })}>
              Política de privacidad
            </Text>
            .
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type OptionCardProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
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
      <Ionicons name={icon} size={30} color={highlighted ? COLORS.primary : COLORS.text} style={styles.cardIcon} />
      <View style={styles.cardTexts}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardDescription}>{description}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = createStyles({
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
    width: 34,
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
  legal: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  legalLink: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});
