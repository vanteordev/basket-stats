import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { categoryLabel } from '@/db/teams';
import { APPLE_UI, COLORS, createStyles, MODERN, PISTA_UI, RADIUS, SPACING } from '@/theme';

/** Vuelve a la pantalla de elección de equipo */
export function goToTeamSelection() {
  if (router.canGoBack()) router.back();
  else router.replace('/equipos');
}

/**
 * Cabecera con el equipo actual (escudo, nombre, categoría · temporada) y botón "Cambiar".
 * Se usa arriba de las pestañas.
 */
export default function TeamHeader() {
  const { team, season } = useCurrentTeam();
  if (!team) return null;

  const meta = [categoryLabel(team), season?.name].filter(Boolean).join(' · ');

  return (
    <View style={styles.container}>
      <TeamBadge size={56} logoUri={team.logo_path} color={team.color} initials={teamInitials(team.name)} />
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1}>
          {team.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      <Pressable
        onPress={goToTeamSelection}
        accessibilityRole="button"
        accessibilityLabel="Cambiar de equipo"
        style={({ pressed }) => [styles.switchButton, pressed && { opacity: 0.7 }]}
      >
        <Ionicons name="swap-horizontal" size={18} color={APPLE_UI ? COLORS.primary : COLORS.text} />
        <Text style={styles.switchText}>Cambiar</Text>
      </Pressable>
    </View>
  );
}

const styles = createStyles({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  texts: {
    flex: 1,
  },
  name: {
    color: COLORS.text,
    // Apple: título grande (Title 2 en negrita) junto al escudo
    fontSize: PISTA_UI ? 24 : APPLE_UI ? 22 : 20,
    fontWeight: '800',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 14,
    marginTop: 2,
  },
  switchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    ...(MODERN ? { backgroundColor: COLORS.fill } : { borderWidth: 1.5, borderColor: COLORS.border }),
  },
  switchText: {
    color: APPLE_UI ? COLORS.primary : COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
});
