import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { categoryLabel } from '@/db/teams';
import { COLORS, createStyles, SPACING } from '@/theme';

/** Vuelve a la pantalla de elección de equipo */
export function goToTeamSelection() {
  if (router.canGoBack()) router.back();
  else router.replace('/equipos');
}

/**
 * Cabecera de las pestañas con TÍTULO GRANDE (HIG → Navigation bars, "Large Title", 34 pt en
 * negrita): el título de la pestaña y, debajo, el equipo y la temporada. A la derecha, el escudo
 * del equipo: tocarlo lleva a elegir otro equipo. Sin `title` (Inicio) el título es el equipo.
 */
export default function TeamHeader({ title }: { title?: string }) {
  const { team, season } = useCurrentTeam();
  if (!team) return null;

  const meta = [categoryLabel(team), season?.name].filter(Boolean).join(' · ');
  const subtitle = title ? `${team.name} · ${meta}` : meta;

  return (
    <View style={styles.container}>
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={title ? 1 : 2} accessibilityRole="header" adjustsFontSizeToFit minimumFontScale={0.7}>
          {title ?? team.name}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Pressable
        onPress={goToTeamSelection}
        accessibilityRole="button"
        accessibilityLabel="Cambiar de equipo"
        hitSlop={8}
        style={({ pressed }) => [styles.badgeButton, pressed && { opacity: 0.7 }]}
      >
        <TeamBadge size={44} logoUri={team.logo_path} color={team.color} initials={teamInitials(team.name)} />
        <View style={styles.swap}>
          <Ionicons name="swap-horizontal" size={12} color={COLORS.primary} />
        </View>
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
  title: {
    color: COLORS.text,
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 15,
    marginTop: 2,
  },
  badgeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swap: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
