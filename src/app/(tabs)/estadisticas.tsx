import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import EmptyState from '@/components/EmptyState';
import Notice from '@/components/Notice';
import { Row, Section } from '@/components/SettingsList';
import SmallButton from '@/components/SmallButton';
import { StatGrid, StatTile } from '@/components/StatTile';
import { BarChart, Block, BoxScoreTable, InsightList, LineupList, ShotChart, type BoxRow } from '@/components/stats/StatsViews';
import TabScreen from '@/components/TabScreen';
import { ChipGroup } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { listRoster, type RosterPlayer } from '@/db/players';
import { loadPlayedMatches } from '@/db/stats';
import { listSeasons, type SeasonListItem } from '@/db/teams';
import { formatDisplayDate } from '@/lib/dates';
import { shareSeasonPdf } from '@/lib/pdf/share';
import { analyzeSeason, TOPIC_LABELS, topicsToWork } from '@/lib/stats/analysis';
import { computeAdvanced, emptyBox, fga, fgm, perGame, reb } from '@/lib/stats/engine';
import { aggregateLineups, aggregatePlayers, aggregateTeam, commonStats, seasonOpponentMode, type PlayedMatch } from '@/lib/stats/season';
import { playerShortName } from '@/lib/text';
import { COLORS, createStyles, SPACING } from '@/theme';

const VIEWS = [
  { value: 'equipo', label: 'Equipo' },
  { value: 'jugadores', label: 'Jugadores' },
  { value: 'quintetos', label: 'Quintetos' },
  { value: 'analisis', label: 'Análisis' },
] as const;
type ViewName = (typeof VIEWS)[number]['value'];

const MODES = [
  { value: 'avg', label: 'Promedios' },
  { value: 'tot', label: 'Totales' },
] as const;

const pctText = (m: number, a: number) => (a > 0 ? `${Math.round((100 * m) / a)}%` : null);
const avg1 = (n: number, g: number) => (g > 0 ? (Math.round((n / g) * 10) / 10).toString().replace('.', ',') : null);

/**
 * Pantalla 12 (funcionalidad 6) — Estadísticas de la temporada con datos reales:
 * Equipo (balance, promedios, tiro, avanzadas, evolución, mapa de tiro), Jugadores (tabla
 * ordenable), Quintetos y Análisis de temporada. Informe PDF y comparar temporadas.
 */
export default function Estadisticas() {
  const db = useSQLiteContext();
  const { team, season, selectSeason } = useCurrentTeam();
  const [view, setView] = useState<ViewName>('equipo');
  const [mode, setMode] = useState<'avg' | 'tot'>('avg');
  const [roster, setRoster] = useState<RosterPlayer[]>([]);
  const [seasons, setSeasons] = useState<SeasonListItem[]>([]);
  const [matches, setMatches] = useState<PlayedMatch[]>([]);
  const [exporting, setExporting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!team || !season) return;
      let active = true;
      Promise.all([listRoster(db, season.id), listSeasons(db, team.id), loadPlayedMatches(db, season.id)]).then(([r, s, m]) => {
        if (!active) return;
        setRoster(r);
        setSeasons(s);
        setMatches(m);
      });
      return () => {
        active = false;
      };
    }, [db, team, season]),
  );

  if (!team || !season) return null;

  const enabled = matches.length > 0 ? commonStats(matches) : [];
  const oppMode = seasonOpponentMode(matches);
  const t = aggregateTeam(matches);
  const g = t.games;
  const players = aggregatePlayers(matches, roster.map((p) => p.id));
  const lineups = aggregateLineups(matches);
  const adv = computeAdvanced(t.us, t.them, enabled, oppMode);
  const names: Record<string, string> = Object.fromEntries(roster.map((p) => [p.id, playerShortName(p)]));
  const insights = analyzeSeason({ matches, enabled, opponentMode: oppMode, periods: 4, names });
  const topics = topicsToWork(insights);
  const chrono = [...matches].sort((a, b) => a.date.localeCompare(b.date));
  const has = (k: (typeof enabled)[number]) => enabled.includes(k);

  const playerRows: BoxRow[] = roster
    .map((p) => {
      const ps = players[p.id];
      return {
        key: p.id,
        label: `${p.number} ${playerShortName(p)}`,
        sublabel: `${ps?.games ?? 0} PJ`,
        box: ps?.total ?? emptyBox(),
        games: mode === 'avg' ? ps?.games : undefined,
        onPress: () => router.push({ pathname: '/jugador/[id]', params: { id: p.id } }),
      };
    })
    .filter((r) => mode === 'tot' || (players[r.key]?.games ?? 0) > 0);

  const exportPdf = async () => {
    setExporting(true);
    try {
      await shareSeasonPdf({
        teamData: team,
        seasonName: season.name,
        games: g,
        wins: t.wins,
        losses: t.losses,
        us: t.us,
        them: t.them,
        players: roster.filter((p) => (players[p.id]?.games ?? 0) > 0).map((p) => ({ label: `${p.number} ${playerShortName(p)}`, box: players[p.id].total, games: players[p.id].games })),
        results: matches.map((m) => ({ dateText: formatDisplayDate(m.date), opponent: m.opponent, us: m.stats.us.pts, them: m.stats.them.pts })),
        insights,
        enabled,
      });
    } catch (e) {
      console.error('[Estadísticas] PDF', e);
      Alert.alert('No se ha podido crear el PDF', 'Inténtalo de nuevo.');
    } finally {
      setExporting(false);
    }
  };

  const pg = perGame(t.us, g);
  const pgThem = perGame(t.them, g);

  return (
    <TabScreen title="Estadísticas">
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Estadísticas {season.name}</Text>
          <SmallButton label={exporting ? 'Preparando…' : 'Informe'} icon="document-text-outline" onPress={exportPdf} />
        </View>

        {seasons.length > 1 && (
          <ChipGroup options={seasons.map((s) => ({ value: s.id, label: s.name }))} value={season.id} onChange={(id) => id && selectSeason(id)} />
        )}

        <ChipGroup options={VIEWS} value={view} onChange={(v) => v && setView(v)} />

        {g === 0 && (
          <Notice variant="info">Aún no hay partidos terminados esta temporada. Las cifras aparecerán cuando registres el primero.</Notice>
        )}

        {/* --- Equipo --- */}
        {view === 'equipo' && (
          <>
            <Block title="Balance">
              <StatGrid>
                <StatTile label="Partidos" value={g} />
                <StatTile label="Victorias" value={t.wins} />
                <StatTile label="Derrotas" value={t.losses} />
                <StatTile label="Racha" value={t.streak} />
              </StatGrid>
            </Block>
            <Block title="Por partido">
              <StatGrid>
                <StatTile label="Pts favor" value={g ? avg1(t.us.pts, g) : null} />
                <StatTile label="Pts contra" value={g ? avg1(t.them.pts, g) : null} />
                <StatTile label="Diferencia" value={g ? avg1(t.us.pts - t.them.pts, g) : null} />
                {has('reb_of') && has('reb_def') && <StatTile label="Rebotes" value={g ? avg1(reb(t.us), g) : null} />}
                {has('ast') && <StatTile label="Asist." value={g ? pg.ast : null} />}
                {has('tov') && <StatTile label="Pérdidas" value={g ? pg.tov : null} />}
                {has('stl') && <StatTile label="Recup." value={g ? pg.stl : null} />}
                {has('foul') && <StatTile label="Faltas" value={g ? pg.pf : null} />}
                {oppMode !== 'marcador' && has('reb_of') && has('reb_def') && <StatTile label="Reb. rival" value={g ? avg1(reb(t.them), g) : null} />}
                {oppMode !== 'marcador' && has('tov') && <StatTile label="Pérd. rival" value={g ? pgThem.tov : null} />}
              </StatGrid>
            </Block>
            <Block title="Tiro">
              <StatGrid>
                <StatTile label="% Tiro" value={pctText(fgm(t.us), fga(t.us))} />
                <StatTile label="% 2" value={pctText(t.us.fg2m, t.us.fg2a)} />
                <StatTile label="% 3" value={pctText(t.us.fg3m, t.us.fg3a)} />
                <StatTile label="% T. libre" value={pctText(t.us.ftm, t.us.fta)} />
              </StatGrid>
            </Block>
            <Block title="Avanzadas">
              <StatGrid>
                <StatTile label="Posesiones" value={adv.possUs != null && g ? avg1(adv.possUs, g) : null} />
                <StatTile label="ORtg" value={adv.ortg} />
                <StatTile label="DRtg" value={adv.drtg} />
                <StatTile label="Net" value={adv.net} />
                <StatTile label="eFG%" value={adv.efg} />
                <StatTile label="TS%" value={adv.ts} />
                <StatTile label="% Reb. of." value={adv.orbPct} />
                <StatTile label="Ast/Pér" value={adv.astTov} />
              </StatGrid>
            </Block>
            {chrono.length > 0 && (
              <Block title="Diferencia de puntos por partido">
                <BarChart values={chrono.map((m) => m.stats.us.pts - m.stats.them.pts)} labels={chrono.map((_, i) => `J${i + 1}`)} />
              </Block>
            )}
            {has('shot_map') && (
              <Block title="Mapa de tiro del equipo">
                <ShotChart shots={t.shots} />
              </Block>
            )}
            <Section>
              <Row icon="git-compare-outline" label="Comparar temporadas" onPress={() => router.push('/comparar-temporadas')} />
            </Section>
          </>
        )}

        {/* --- Jugadores --- */}
        {view === 'jugadores' &&
          (roster.length === 0 ? (
            <EmptyState icon="people-outline" title="No hay jugadores en la plantilla" actionLabel="Ir a la plantilla" onAction={() => router.navigate('/plantilla')} />
          ) : (
            <>
              <ChipGroup options={MODES} value={mode} onChange={(v) => v && setMode(v)} />
              <BoxScoreTable rows={playerRows} enabled={enabled.length ? enabled : ['tiros']} />
              <Text style={styles.hint}>Toca un jugador para ver su ficha completa.</Text>
            </>
          ))}

        {/* --- Quintetos --- */}
        {view === 'quintetos' &&
          (has('subs') || g === 0 ? (
            <LineupList lineups={lineups} name={(pid) => names[pid] ?? 'Jugador'} limit={12} />
          ) : (
            <Notice variant="info">Para ver quintetos hay que registrar los cambios en todos los partidos.</Notice>
          ))}

        {/* --- Análisis --- */}
        {view === 'analisis' && (
          <>
            <InsightList insights={insights} empty="Cuando haya partidos terminados verás aquí el análisis de la temporada." />
            {topics.length > 0 && (
              <Block title="Para trabajar">
                <Text style={styles.text}>{topics.map((x) => TOPIC_LABELS[x]).join(', ')}</Text>
              </Block>
            )}
            <Section>
              <Row
                icon="barbell-outline"
                label="Ejercicios recomendados"
                onPress={() => router.push({ pathname: '/entrenamientos/ejercicios', params: { temas: topics.join(',') } })}
              />
              <Row icon="calendar-outline" label="Planificar entrenamiento" onPress={() => router.push('/entrenamientos/nuevo')} />
            </Section>
          </>
        )}
      </View>
    </TabScreen>
  );
}

const styles = createStyles({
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
  hint: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  text: {
    color: COLORS.text,
    fontSize: 15,
  },
});
