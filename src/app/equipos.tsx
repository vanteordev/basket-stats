import { useCallback, useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import LoadingScreen from '@/components/LoadingScreen';
import PrimaryButton from '@/components/PrimaryButton';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { categoryLabel, listTeams, type TeamListItem } from '@/db/teams';
import { COLORS, createStyles, DESIGN, RADIUS, SPACING } from '@/theme';

/** A partir de este ancho (tablets) las tarjetas se muestran en 2 columnas */
const TWO_COLUMNS_MIN_WIDTH = 700;

/**
 * Transición desde la carga (según el diseño elegido, src/design/options.ts):
 * - "lateral": pasar una foto. La carga sale por la izquierda mientras esta pantalla entra por la
 *   derecha, a la vez. Rápida al principio y suave al final.
 * - "fundido": la carga se desvanece mientras aparece esta pantalla (la animación original).
 * Si el móvil tiene "Reducir movimiento", siempre fundido (lo pide Apple: HIG → Accessibility).
 */
const SLIDE_MS = 420;
const SLIDE_EASING = Easing.bezier(0.22, 1, 0.36, 1);
const CROSSFADE_MS = 350;
/** Al llegar desde otro sitio (crear equipo, cambiar de equipo…), aparece con un fundido corto */
const FADE_MS = 200;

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

  // --- Entrada animada (la navegación nativa de esta pantalla va sin animación: ver _layout) ---
  const params = useLocalSearchParams<{ entrada?: string; t?: string; logo?: string; color?: string; initials?: string }>();
  const fromLoading = params.entrada === 'carga';
  // null = aún no se sabe si el móvil tiene "Reducir movimiento" (la animación espera a saberlo)
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => setReduceMotion(false));
  }, []);
  const lateral = fromLoading && DESIGN.loadingExit === 'lateral' && reduceMotion === false;
  // 0 → 1: de la pantalla anterior a esta
  const [progress] = useState(() => new Animated.Value(0));
  const [showLoading, setShowLoading] = useState(fromLoading);

  useEffect(() => {
    if (reduceMotion === null) return;
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: lateral ? SLIDE_MS : fromLoading ? CROSSFADE_MS : FADE_MS,
      easing: lateral ? SLIDE_EASING : Easing.inOut(Easing.quad),
      useNativeDriver: true,
    });
    anim.start(({ finished }) => {
      if (finished) setShowLoading(false);
    });
    return () => anim.stop();
  }, [fromLoading, lateral, progress, reduceMotion]);

  const contentStyle = lateral
    ? { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }) }] }
    : { opacity: progress };
  const loadingStyle = lateral
    ? { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -width] }) }] }
    : { opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) };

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
    <View style={styles.stage}>
      <Animated.View style={[styles.stage, contentStyle]}>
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
      </Animated.View>

      {showLoading && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, loadingStyle]}
        >
          <LoadingScreen
            startAtMs={Number(params.t) || 0}
            teamLogoUri={params.logo || null}
            teamColor={params.color || null}
            teamInitials={params.initials || null}
          />
        </Animated.View>
      )}
    </View>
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

const styles = createStyles({
  stage: {
    flex: 1,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
  },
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
