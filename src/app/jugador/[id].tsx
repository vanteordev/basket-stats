import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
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
import { soon } from '@/lib/soon';
import { playerFullName } from '@/lib/text';
import { COLORS, RADIUS, SPACING } from '@/theme';

type Data = {
  player: Player;
  number: string | null;
  seasons: { season_id: string; name: string; number: string }[];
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
      Promise.all([getPlayer(db, id), getPlayerNumber(db, id, season.id), listPlayerSeasons(db, id)]).then(
        ([player, number, seasons]) => {
          if (!active) return;
          if (!player) {
            router.back();
            return;
          }
          setData({ player, number, seasons });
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

  const { player, number, seasons } = data;
  const age = ageOn(player.birth_date);
  const subtitle = [positionLabel(player.position), age != null ? `${age} años` : null]
    .filter(Boolean)
    .join(' · ');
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
        <SmallButton label="✏️ Editar" onPress={edit} />
        <SmallButton label="📄 Ficha PDF" onPress={soon('Ficha PDF del jugador')} />
        <SmallButton label="📤 Compartir" onPress={soon('Compartir ficha')} />
      </View>

      {number === null && (
        <>
          <Notice variant="warning">No está en la plantilla de {season.name}.</Notice>
          <PrimaryButton label={`Dar de alta en ${season.name}`} variant="secondary" onPress={edit} />
        </>
      )}

      {/* --- Estadísticas de la temporada --- */}
      <Section title={`Estadísticas ${season.name}`} footer="Promedios por partido. Se calcularán con los partidos que registres.">
        <View style={styles.statsBox}>
          <StatGrid>
            <StatTile label="Partidos" />
            <StatTile label="Minutos" />
            <StatTile label="Puntos" />
            <StatTile label="Rebotes" />
            <StatTile label="Asist." />
            <StatTile label="Valoración" />
            <StatTile label="% Tiro" />
            <StatTile label="% Triple" />
            <StatTile label="% T. libre" />
            <StatTile label="+/-" />
          </StatGrid>
        </View>
      </Section>

      <Section title="Mapa de tiro">
        <Row icon="locate-outline" label="Ver mapa de tiro" description="Dónde tira y desde dónde acierta" onPress={soon('Mapa de tiro')} />
      </Section>

      {/* --- Partido a partido --- */}
      <View style={styles.block}>
        <Text style={styles.blockTitle}>Partido a partido</Text>
        <EmptyState
          icon="basketball-outline"
          title="Sin partidos todavía"
          text="Cuando juegue su primer partido verás aquí su estadística de cada uno."
        />
      </View>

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

const styles = StyleSheet.create({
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
  notes: {
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 22,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
});
