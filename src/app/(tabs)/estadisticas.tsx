import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import EmptyState from '@/components/EmptyState';
import Notice from '@/components/Notice';
import PlayerAvatar from '@/components/PlayerAvatar';
import SmallButton from '@/components/SmallButton';
import { StatGrid, StatTile } from '@/components/StatTile';
import TabScreen from '@/components/TabScreen';
import { ChipGroup } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { listMatches } from '@/db/matches';
import { listRoster, type RosterPlayer } from '@/db/players';
import { listSeasons, type SeasonListItem } from '@/db/teams';
import { soon } from '@/lib/soon';
import { playerShortName } from '@/lib/text';
import { COLORS, RADIUS, SPACING } from '@/theme';

const VIEWS = [
  { value: 'equipo', label: 'Equipo' },
  { value: 'jugadores', label: 'Jugadores' },
  { value: 'quintetos', label: 'Quintetos' },
  { value: 'analisis', label: 'Análisis' },
] as const;
type View_ = (typeof VIEWS)[number]['value'];

const PLAYER_SORT = [
  { value: 'pts', label: 'Puntos' },
  { value: 'reb', label: 'Rebotes' },
  { value: 'ast', label: 'Asist.' },
  { value: 'val', label: 'Valoración' },
  { value: 'min', label: 'Minutos' },
] as const;
type PlayerSort = (typeof PLAYER_SORT)[number]['value'];

const PLAYER_COLUMNS = ['PJ', 'MIN', 'PTS', 'REB', 'AST', 'VAL'];

/**
 * Pantalla 12 — Estadísticas de la temporada. Estructura completa con 4 vistas:
 * Equipo (básicas y avanzadas), Jugadores (tabla), Quintetos y Análisis (motor de reglas).
 * Los números aparecen como "—" hasta que exista el registro de partidos en directo.
 */
export default function Estadisticas() {
  const db = useSQLiteContext();
  const { team, season, selectSeason } = useCurrentTeam();
  const [view, setView] = useState<View_>('equipo');
  const [sort, setSort] = useState<PlayerSort>('pts');
  const [roster, setRoster] = useState<RosterPlayer[]>([]);
  const [seasons, setSeasons] = useState<SeasonListItem[]>([]);
  const [played, setPlayed] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!team || !season) return;
      let active = true;
      Promise.all([listRoster(db, season.id), listSeasons(db, team.id), listMatches(db, season.id)]).then(
        ([r, s, m]) => {
          if (!active) return;
          setRoster(r);
          setSeasons(s);
          setPlayed(m.filter((x) => x.status === 'finalizado').length);
        },
      );
      return () => {
        active = false;
      };
    }, [db, team, season]),
  );

  if (!team || !season) return null;

  return (
    <TabScreen>
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Estadísticas {season.name}</Text>
          <SmallButton label="📄 Informe" onPress={soon('Informe de temporada en PDF')} />
        </View>

        {seasons.length > 1 && (
          <ChipGroup
            options={seasons.map((s) => ({ value: s.id, label: s.name }))}
            value={season.id}
            onChange={(id) => id && selectSeason(id)}
          />
        )}

        <ChipGroup options={VIEWS} value={view} onChange={(v) => v && setView(v)} />

        {played === 0 && (
          <Notice variant="info">
            Aún no hay partidos jugados esta temporada. Las cifras aparecerán cuando registres el
            primero.
          </Notice>
        )}

        {/* --- Equipo --- */}
        {view === 'equipo' && (
          <>
            <Block title="Balance">
              <StatGrid>
                <StatTile label="Partidos" value={played} />
                <StatTile label="Victorias" />
                <StatTile label="Derrotas" />
                <StatTile label="Racha" />
              </StatGrid>
            </Block>
            <Block title="Por partido">
              <StatGrid>
                <StatTile label="Pts favor" />
                <StatTile label="Pts contra" />
                <StatTile label="Diferencia" />
                <StatTile label="Rebotes" />
                <StatTile label="Asist." />
                <StatTile label="Pérdidas" />
                <StatTile label="Recup." />
                <StatTile label="Faltas" />
              </StatGrid>
            </Block>
            <Block title="Tiro">
              <StatGrid>
                <StatTile label="% Tiro" />
                <StatTile label="% 2" />
                <StatTile label="% 3" />
                <StatTile label="% T. libre" />
              </StatGrid>
            </Block>
            <Block title="Avanzadas">
              <StatGrid>
                <StatTile label="Posesiones" />
                <StatTile label="ORtg" />
                <StatTile label="DRtg" />
                <StatTile label="Net" />
                <StatTile label="eFG%" />
                <StatTile label="TS%" />
                <StatTile label="% Reb. of." />
                <StatTile label="% Pérdidas" />
              </StatGrid>
            </Block>
            <View style={styles.actions}>
              <SmallButton label="📊 Evolución por partido" onPress={soon('Gráfica de evolución')} />
              <SmallButton label="🎯 Mapa de tiro del equipo" onPress={soon('Mapa de tiro del equipo')} />
              <SmallButton label="↔️ Comparar temporadas" onPress={soon('Comparar temporadas')} />
            </View>
          </>
        )}

        {/* --- Jugadores --- */}
        {view === 'jugadores' && (
          <>
            <ChipGroup options={PLAYER_SORT} value={sort} onChange={(v) => v && setSort(v)} />
            {roster.length === 0 ? (
              <EmptyState
                icon="people-outline"
                title="No hay jugadores en la plantilla"
                actionLabel="Ir a la plantilla"
                onAction={() => router.navigate('/plantilla')}
              />
            ) : (
              <View style={styles.table}>
                <View style={[styles.tableRow, styles.tableHead]}>
                  <Text style={[styles.headCell, styles.nameCell]}>Jugador</Text>
                  {PLAYER_COLUMNS.map((c) => (
                    <Text key={c} style={styles.headCell}>
                      {c}
                    </Text>
                  ))}
                </View>
                {roster.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push({ pathname: '/jugador/[id]', params: { id: p.id } })}
                    style={({ pressed }) => [styles.tableRow, pressed && { backgroundColor: COLORS.surfacePressed }]}
                  >
                    <View style={[styles.nameCell, styles.nameWrap]}>
                      <PlayerAvatar size={28} photoUri={p.photo_path} number={p.number} color={team.color} />
                      <Text style={styles.playerName} numberOfLines={1}>
                        {playerShortName(p)}
                      </Text>
                    </View>
                    {PLAYER_COLUMNS.map((c) => (
                      <Text key={c} style={styles.cell}>
                        —
                      </Text>
                    ))}
                  </Pressable>
                ))}
              </View>
            )}
            <Text style={styles.hint}>Toca un jugador para ver su ficha completa.</Text>
          </>
        )}

        {/* --- Quintetos --- */}
        {view === 'quintetos' && (
          <EmptyState
            icon="git-network-outline"
            title="Quintetos"
            text="Verás qué combinaciones de 5 jugadores funcionan mejor: minutos juntos, puntos a favor y en contra y +/-. Se calcula con los cambios que registres en el partido."
          />
        )}

        {/* --- Análisis --- */}
        {view === 'analisis' && (
          <>
            <EmptyState
              icon="bulb-outline"
              title="Análisis automático"
              text="Al terminar los partidos, la app detectará puntos fuertes y débiles y te los explicará con frases claras."
            />
            <View style={styles.example}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color={COLORS.textMuted} />
              <Text style={styles.exampleText}>
                Ejemplo: «Habéis perdido el rebote ofensivo 14-5; en las derrotas os pasa en el 80 % de
                los partidos».
              </Text>
            </View>
            <SmallButton label="🏋️ Ejercicios recomendados" onPress={soon('Ejercicios recomendados', 'La biblioteca de ejercicios llegará en la versión 2.')} />
          </>
        )}
      </View>
    </TabScreen>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.block}>
      <Text style={styles.blockTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: SPACING.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  title: {
    flex: 1,
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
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
  actions: {
    gap: SPACING.sm,
    alignItems: 'flex-start',
  },
  table: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tableHead: {
    minHeight: 36,
  },
  headCell: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  nameCell: {
    flex: 3,
    textAlign: 'left',
  },
  nameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  playerName: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  cell: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  hint: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  example: {
    flexDirection: 'row',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  exampleText: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 20,
  },
});
