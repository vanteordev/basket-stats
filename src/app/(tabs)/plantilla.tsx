import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import EmptyState from '@/components/EmptyState';
import PlayerAvatar from '@/components/PlayerAvatar';
import PrimaryButton from '@/components/PrimaryButton';
import SmallButton from '@/components/SmallButton';
import TabScreen from '@/components/TabScreen';
import { useCurrentTeam } from '@/context/CurrentTeam';
import {
  addToSeason,
  isNumberTaken,
  listFormerPlayers,
  listRoster,
  positionLabel,
  type Player,
  type RosterPlayer,
} from '@/db/players';
import { formatDisplayDate } from '@/lib/dates';
import { shareRosterPdf } from '@/lib/pdf/share';
import { playerFullName } from '@/lib/text';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

type Former = Player & { last_number: string | null };

/**
 * Pantalla 1 — Plantilla de la temporada que se está viendo, ordenada por dorsal.
 * - Tocar un jugador → su ficha.
 * - "Añadir jugador" → alta.
 * - Jugadores de otras temporadas / dados de baja → "Recuperar".
 */
export default function Plantilla() {
  const db = useSQLiteContext();
  const { team, season } = useCurrentTeam();
  const [roster, setRoster] = useState<RosterPlayer[] | null>(null);
  const [former, setFormer] = useState<Former[]>([]);
  const [showFormer, setShowFormer] = useState(false);

  const load = useCallback(async () => {
    if (!team || !season) return;
    const [r, f] = await Promise.all([listRoster(db, season.id), listFormerPlayers(db, team.id, season.id)]);
    setRoster(r);
    setFormer(f);
  }, [db, team, season]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!team || !season) return null;

  const recover = async (p: Former) => {
    // Si su último dorsal está libre, se recupera directamente; si no, hay que elegir otro
    if (p.last_number && !(await isNumberTaken(db, season.id, p.last_number))) {
      await addToSeason(db, p.id, season.id, p.last_number);
      load();
    } else {
      Alert.alert(
        'Elige un dorsal',
        p.last_number
          ? `El dorsal ${p.last_number} ya lo lleva otro jugador. Elige otro para ${p.first_name}.`
          : `Elige el dorsal de ${p.first_name} para esta temporada.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Elegir', onPress: () => router.push({ pathname: '/jugador/editar/[id]', params: { id: p.id } }) },
        ],
      );
    }
  };

  return (
    <TabScreen title="Plantilla">
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <View style={styles.flex}>
            <Text style={styles.title}>Plantilla {season.name}</Text>
            <Text style={styles.subtitle}>
              {roster ? `${roster.length} ${roster.length === 1 ? 'jugador' : 'jugadores'}` : ' '}
            </Text>
          </View>
          <SmallButton label="Temporadas" onPress={() => router.push('/equipo/temporadas')} />
        </View>

        <PrimaryButton label="＋ Añadir jugador" onPress={() => router.push('/jugador/nuevo')} />

        {roster && roster.length === 0 && (
          <EmptyState
            icon="people-outline"
            title="Aún no hay jugadores"
            text="Añade a los jugadores con su dorsal. Solo hacen falta el nombre y el número; el resto puedes completarlo cuando quieras."
          />
        )}

        {roster && roster.length > 0 && (
          <View style={styles.list}>
            {roster.map((p) => (
              <PlayerRow
                key={p.id}
                player={p}
                number={p.number}
                color={team.color}
                onPress={() => router.push({ pathname: '/jugador/[id]', params: { id: p.id } })}
              />
            ))}
          </View>
        )}

        {roster && roster.length > 0 && (
          <SmallButton
            label="Exportar plantilla en PDF"
            icon="document-text-outline"
            onPress={() =>
              shareRosterPdf({
                teamData: team,
                seasonName: season.name,
                players: roster.map((p) => ({
                  number: p.number,
                  name: playerFullName(p),
                  position: positionLabel(p.position) ?? '',
                  birth: formatDisplayDate(p.birth_date),
                  height: p.height_cm ? `${p.height_cm} cm` : '',
                })),
              }).catch((e) => {
                console.error('[Plantilla] PDF', e);
                Alert.alert('No se ha podido crear el PDF', 'Inténtalo de nuevo.');
              })
            }
          />
        )}

        {former.length > 0 && (
          <View style={styles.formerBlock}>
            <Pressable
              onPress={() => setShowFormer((v) => !v)}
              accessibilityRole="button"
              style={styles.formerToggle}
            >
              <Text style={styles.formerTitle}>Otros jugadores del equipo ({former.length})</Text>
              <Ionicons name={showFormer ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.textMuted} />
            </Pressable>
            {showFormer && (
              <>
                <Text style={styles.formerHint}>
                  Dados de baja o de otras temporadas. Recupéralos para añadirlos a {season.name}.
                </Text>
                <View style={styles.list}>
                  {former.map((p) => (
                    <PlayerRow
                      key={p.id}
                      player={p}
                      number={p.last_number}
                      color={COLORS.border}
                      dimmed
                      onPress={() => router.push({ pathname: '/jugador/[id]', params: { id: p.id } })}
                      action={<SmallButton label="Recuperar" onPress={() => recover(p)} />}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        )}
      </View>
    </TabScreen>
  );
}

type PlayerRowProps = {
  player: Player;
  number: string | null;
  color: string;
  onPress: () => void;
  dimmed?: boolean;
  action?: React.ReactNode;
};

function PlayerRow({ player, number, color, onPress, dimmed, action }: PlayerRowProps) {
  const position = positionLabel(player.position);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ficha de ${playerFullName(player)}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: COLORS.surfacePressed }, dimmed && { opacity: 0.75 }]}
    >
      <PlayerAvatar size={48} photoUri={player.photo_path} number={number} color={color} />
      <Text style={styles.number}>{number ?? '–'}</Text>
      <View style={styles.flex}>
        <Text style={styles.name} numberOfLines={1}>
          {playerFullName(player)}
        </Text>
        {(player.nickname || position) && (
          <Text style={styles.meta} numberOfLines={1}>
            {[player.nickname && `«${player.nickname}»`, position].filter(Boolean).join(' · ')}
          </Text>
        )}
      </View>
      {action ?? <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />}
    </Pressable>
  );
}

const styles = createStyles({
  content: {
    gap: SPACING.lg,
  },
  flex: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  list: {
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
    minHeight: 68,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  number: {
    width: 32,
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  name: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  formerBlock: {
    gap: SPACING.sm,
  },
  formerToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  formerTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  formerHint: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
});
