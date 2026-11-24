import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import PrimaryButton from '@/components/PrimaryButton';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { categoryLabel, listTeams, type TeamListItem } from '@/db/teams';
import { COLORS, RADIUS, SPACING } from '@/theme';

/** A partir de este ancho (tablets) las tarjetas se muestran en 2 columnas */
const TWO_COLUMNS_MIN_WIDTH = 700;

/**
 * Elegir equipo. Es lo primero que se ve al abrir la app (si ya hay equipos).
 * - Tocar un equipo → se abre su inicio.
 * - Lápiz → editar (y desde ahí, borrar con confirmación segura).
 * - "Añadir equipo" siempre visible abajo.
 */
export default function Equipos() {
  const db = useSQLiteContext();
  const { team: currentTeam, selectTeam } = useCurrentTeam();
  const { width } = useWindowDimensions();
  const [teams, setTeams] = useState<TeamListItem[] | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  // Recargar cada vez que se vuelve a esta pantalla (tras crear, editar o borrar)
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setOpening(null);
      listTeams(db).then((list) => {
        if (!active) return;
        if (list.length === 0) {
          // Se han borrado todos los equipos → volver al primer uso
          router.replace('/empezar');
          return;
        }
        setTeams(list);
      });
      return () => {
        active = false;
      };
    }, [db]),
  );

  const open = async (teamId: string) => {
    if (opening) return;
    setOpening(teamId);
    await selectTeam(teamId);
    router.push('/inicio');
  };

  const twoColumns = width >= TWO_COLUMNS_MIN_WIDTH;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Elige equipo</Text>
        <Text style={styles.subtitle}>¿Con qué equipo vas a trabajar ahora?</Text>
      </View>

      {!teams ? (
        <View style={styles.loading}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          <View style={[styles.grid, twoColumns && styles.gridTwo]}>
            {teams.map((t) => (
              <View key={t.id} style={twoColumns ? styles.cellTwo : styles.cellOne}>
                <TeamCard
                  team={t}
                  isLastUsed={t.id === currentTeam?.id}
                  loading={opening === t.id}
                  onOpen={() => open(t.id)}
                  onEdit={() =>
                    router.push({ pathname: '/equipo/editar/[id]', params: { id: t.id } })
                  }
                />
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      <View style={styles.footer}>
        <PrimaryButton label="＋ Añadir equipo" onPress={() => router.push('/equipo/nuevo')} />
      </View>
    </SafeAreaView>
  );
}

type TeamCardProps = {
  team: TeamListItem;
  isLastUsed: boolean;
  loading: boolean;
  onOpen: () => void;
  onEdit: () => void;
};

function TeamCard({ team, isLastUsed, loading, onOpen, onEdit }: TeamCardProps) {
  const meta = [categoryLabel(team), team.season_name].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${team.name}`}
      style={({ pressed }) => [
        styles.card,
        { borderLeftColor: team.color },
        pressed && { backgroundColor: COLORS.surfacePressed },
      ]}
    >
      <TeamBadge size={64} logoUri={team.logo_path} color={team.color} initials={teamInitials(team.name)} />
      <View style={styles.cardTexts}>
        <Text style={styles.cardName} numberOfLines={2}>
          {team.name}
        </Text>
        <Text style={styles.cardMeta} numberOfLines={1}>
          {meta}
        </Text>
        {isLastUsed && <Text style={styles.lastUsed}>Último usado</Text>}
      </View>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} />
      ) : (
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Editar ${team.name}`}
          style={({ pressed }) => [styles.editButton, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="pencil" size={20} color={COLORS.text} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
    gap: SPACING.xs,
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 16,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
  grid: {
    gap: SPACING.md,
  },
  gridTwo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cellOne: {
    width: '100%',
  },
  cellTwo: {
    // 2 columnas con el hueco (gap) entre ellas
    width: '48.5%',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 6,
  },
  cardTexts: {
    flex: 1,
    gap: 2,
  },
  cardName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  cardMeta: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  lastUsed: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  editButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
