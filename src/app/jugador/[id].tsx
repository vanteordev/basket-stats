import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import EmptyState from '@/components/EmptyState';
import Notice from '@/components/Notice';
import PlayerAvatar from '@/components/PlayerAvatar';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { Row, Section } from '@/components/SettingsList';
import SmallButton from '@/components/SmallButton';
import { StatGrid, StatTile } from '@/components/StatTile';
import { useCurrentTeam } from '@/context/CurrentTeam';
import {
  getPlayer,
  getPlayerNumber,
  handLabel,
  listPlayerSeasons,
  positionLabel,
  type Player,
} from '@/db/players';
import { ageOn, formatDisplayDate } from '@/lib/dates';
import { loadPlayerMatches } from '@/db/stats';
import { sharePlayerPdf } from '@/lib/pdf/share';
import { visibleColumns } from '@/lib/stats/columns';
import { aggregatePlayers, commonStats, type PlayerSeason } from '@/lib/stats/season';
import { ShotChart } from '@/components/stats/StatsViews';
import type { StatKey } from '@/lib/stats/catalog';
import { playerFullName } from '@/lib/text';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

type Data = {
  player: Player;
  number: string | null;
  seasons: { season_id: string; name: string; number: string }[];
  /** Temporada que se está viendo, calculada a partir de los partidos */
  season: PlayerSeason;
  enabled: StatKey[];
};

/**
 * Pantalla 3 — Ficha de jugador: datos, estadísticas de la temporada (vacías hasta que haya
 * partidos), partido a partido, historial por temporadas y exportar a PDF (pendiente).
 */
export default function FichaJugador() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team, season } = useCurrentTeam();
  const [data, setData] = useState<Data | null>(null);

  // Recargar al volver de "Editar" (y salir si el jugador se ha borrado)
  useFocusEffect(
    useCallback(() => {
      if (!id || !season) return;
      let active = true;
      Promise.all([getPlayer(db, id), getPlayerNumber(db, id, season.id), listPlayerSeasons(db, id), loadPlayerMatches(db, id)]).then(
        ([player, number, seasons, matches]) => {
          if (!active) return;
          if (!player) {
            router.back();
            return;
          }
          const inSeason = matches.filter((m) => m.seasonId === season.id);
          setData({
            player,
            number,
            seasons,
            season: aggregatePlayers(inSeason, [id])[id],
            enabled: inSeason.length > 0 ? commonStats(inSeason) : ['tiros'],
          });
        },
      );
      return () => {
        active = false;
      };
    }, [db, id, season]),
  );

  if (!team || !season || !data) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const { player, number, seasons, season: ps, enabled } = data;
  const cols = visibleColumns(enabled);
  const col = (key: string) => cols.find((c) => c.key === key);
  const avgOf = (key: string) => (ps.games > 0 && col(key) ? col(key)!.value(ps.total, ps.games) : null);
  const pctOf = (m: number, a: number) => (a > 0 ? `${Math.round((100 * m) / a)}%` : null);
  const age = ageOn(player.birth_date);
  const subtitle = [positionLabel(player.position), age != null ? `${age} años` : null]
    .filter(Boolean)
    .join(' · ');
  const exportPdf = async () => {
    try {
      await sharePlayerPdf({
        teamData: team,
        photoUri: player.photo_path,
        fullName: playerFullName(player),
        nickname: player.nickname,
        number,
        facts: [
          { label: 'Posición', value: positionLabel(player.position) ?? '—' },
          { label: 'Edad', value: age != null ? `${age} años` : '—' },
          { label: 'Altura', value: player.height_cm ? `${player.height_cm} cm` : '—' },
          { label: 'Peso', value: player.weight_kg ? `${player.weight_kg} kg` : '—' },
          { label: 'Mano', value: handLabel(player.hand) ?? '—' },
        ],
        seasonName: season.name,
        games: ps.games,
        total: ps.total,
        log: ps.log.map((g) => ({ label: `${formatDisplayDate(g.date)} ${g.opponent}`, box: g.box })),
        enabled,
        shots: ps.shots,
        notes: player.notes,
      });
    } catch (e) {
      console.error('[Ficha] PDF', e);
      Alert.alert('No se ha podido crear el PDF', 'Inténtalo de nuevo.');
    }
  };
  const edit = () => router.push({ pathname: '/jugador/editar/[id]', params: { id: player.id } });

  return (
    <Screen>
      <Stack.Screen options={{ title: player.nickname || player.first_name }} />

      {/* --- Cabecera --- */}
      <View style={styles.header}>
        <PlayerAvatar size={104} photoUri={player.photo_path} number={number} color={team.color} />
        <View style={styles.headerTexts}>
          {number !== null && <Text style={[styles.number, { color: COLORS.primary }]}>#{number}</Text>}
          <Text style={styles.name}>{playerFullName(player)}</Text>
          {player.nickname && <Text style={styles.nickname}>«{player.nickname}»</Text>}
          {subtitle !== '' && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </View>

      <View style={styles.actions}>
        <SmallButton label="Editar" icon="create-outline" onPress={edit} />
        <SmallButton label="Ficha en PDF" icon="share-outline" onPress={exportPdf} />
      </View>

      {number === null && (
        <>
          <Notice variant="warning">No está en la plantilla de {season.name}.</Notice>
          <PrimaryButton label={`Dar de alta en ${season.name}`} variant="secondary" onPress={edit} />
        </>
      )}

      {/* --- Estadísticas de la temporada --- */}
      <Section
        title={`Estadísticas ${season.name}`}
        footer={ps.games > 0 ? `Promedios por partido (${ps.games} ${ps.games === 1 ? 'partido' : 'partidos'}).` : 'Se calcularán con los partidos que registres.'}
      >
        <View style={styles.statsBox}>
          <StatGrid>
            <StatTile label="Partidos" value={ps.games} />
            {col('min') && <StatTile label="Minutos" value={avgOf('min')} />}
            <StatTile label="Puntos" value={avgOf('pts')} />
            {col('reb') && <StatTile label="Rebotes" value={avgOf('reb')} />}
            {col('ast') && <StatTile label="Asist." value={avgOf('ast')} />}
            {col('val') && <StatTile label="Valoración" value={avgOf('val')} />}
            <StatTile label="% Tiro" value={pctOf(ps.total.fg2m + ps.total.fg3m, ps.total.fg2a + ps.total.fg3a)} />
            <StatTile label="% Triple" value={pctOf(ps.total.fg3m, ps.total.fg3a)} />
            <StatTile label="% T. libre" value={pctOf(ps.total.ftm, ps.total.fta)} />
            {col('pm') && <StatTile label="+/-" value={avgOf('pm')} />}
          </StatGrid>
        </View>
      </Section>

      {/* --- Partido a partido --- */}
      <View style={styles.block}>
        <Text style={styles.blockTitle}>Partido a partido</Text>
        {ps.log.length === 0 ? (
          <EmptyState
            icon="basketball-outline"
            title="Sin partidos todavía"
            text="Cuando juegue su primer partido verás aquí su estadística de cada uno."
          />
        ) : (
          <View style={styles.log}>
            {ps.log.map((g) => (
              <Pressable
                key={g.matchId}
                onPress={() => router.push({ pathname: '/partido/[id]', params: { id: g.matchId } })}
                style={({ pressed }) => [styles.logRow, pressed && { opacity: 0.7 }]}
              >
                <Text style={[styles.logOutcome, { color: g.outcome === 'victoria' ? COLORS.success : g.outcome === 'derrota' ? COLORS.danger : COLORS.textMuted }]}>
                  {g.outcome === 'victoria' ? 'V' : g.outcome === 'derrota' ? 'D' : 'E'}
                </Text>
                <View style={styles.flex}>
                  <Text style={styles.logRival} numberOfLines={1}>
                    {g.opponent}
                  </Text>
                  <Text style={styles.logDate}>{formatDisplayDate(g.date)}</Text>
                </View>
                <Text style={styles.logStats}>
                  {[col('min') && `${col('min')!.value(g.box)} min`, `${g.box.pts} pts`, col('reb') && `${col('reb')!.value(g.box)} reb`, col('ast') && `${g.box.ast} ast`]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* --- Mapa de tiro --- */}
      {enabled.includes('shot_map') && (
        <View style={styles.block}>
          <Text style={styles.blockTitle}>Mapa de tiro {season.name}</Text>
          <ShotChart shots={ps.shots} />
        </View>
      )}

      {/* --- Datos personales --- */}
      <Section title="Datos">
        <Row icon="calendar-outline" label="Nacimiento" value={player.birth_date ? `${formatDisplayDate(player.birth_date)}${age != null ? ` (${age})` : ''}` : '—'} />
        <Row icon="resize-outline" label="Altura" value={player.height_cm ? `${player.height_cm} cm` : '—'} />
        <Row icon="barbell-outline" label="Peso" value={player.weight_kg ? `${player.weight_kg} kg` : '—'} />
        <Row icon="hand-left-outline" label="Mano dominante" value={handLabel(player.hand) ?? '—'} />
        <Row icon="shirt-outline" label="Posición" value={positionLabel(player.position) ?? '—'} />
      </Section>

      {player.notes && (
        <Section title="Notas">
          <Text style={styles.notes}>{player.notes}</Text>
        </Section>
      )}

      {/* --- Historial --- */}
      <Section title="Historial en el equipo">
        {seasons.length === 0 ? (
          <Row label="Sin temporadas" />
        ) : (
          seasons.map((s) => (
            <Row key={s.season_id} icon="time-outline" label={`Temporada ${s.name}`} value={`Dorsal ${s.number}`} />
          ))
        )}
      </Section>
    </Screen>
  );
}

const styles = createStyles({
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  headerTexts: {
    flex: 1,
    gap: 2,
  },
  number: {
    fontSize: 28,
    fontWeight: '900',
  },
  name: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  nickname: {
    color: COLORS.textMuted,
    fontSize: 15,
    fontStyle: 'italic',
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 15,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  statsBox: {
    padding: SPACING.sm,
  },
  block: {
    gap: SPACING.sm,
  },
  blockTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  flex: {
    flex: 1,
  },
  log: {
    gap: SPACING.xs,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 52,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  logOutcome: {
    fontSize: 16,
    fontWeight: '900',
    width: 18,
  },
  logRival: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  logDate: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  logStats: {
    color: COLORS.text,
    fontSize: 13,
  },
  notes: {
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 22,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
});
