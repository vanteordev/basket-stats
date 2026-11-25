import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { CompareBars, PointsSplitBar, RankedBars, ShootingRings } from '@/components/charts/Charts';
import Notice from '@/components/Notice';
import Screen from '@/components/Screen';
import { Row, Section } from '@/components/SettingsList';
import { StatGrid, StatTile } from '@/components/StatTile';
import { ChipGroup } from '@/components/form';
import { Block, BoxScoreTable, InsightList, LeadChart, LineupList, PeriodTable, ShotChart, type BoxRow } from '@/components/stats/StatsViews';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { deleteMatch, matchStats, matchTypeLabel, type SquadPlayer, getMatchSquad } from '@/db/matches';
import { reopenMatch } from '@/db/events';
import { loadMatchStats, loadPlayedMatches, type LoadedMatch } from '@/db/stats';
import { formatMatchDate } from '@/lib/dates';
import { matchOutcome } from '@/lib/matchRules';
import { shareMatchPdf } from '@/lib/pdf/share';
import { analyzeMatch, TOPIC_LABELS, topicsToWork, type Insight } from '@/lib/stats/analysis';
import { compareRows, topScorers } from '@/lib/stats/charts';
import { standouts } from '@/lib/stats/resultCard';
import { computeAdvanced, emptyBox, pct, fga, fgm, reb } from '@/lib/stats/engine';
import { periodLabel } from '@/lib/stats/events';
import type { PlayedMatch } from '@/lib/stats/season';
import { playerShortName } from '@/lib/text';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

const TABS = [
  { value: 'resumen', label: 'Resumen' },
  { value: 'jugadores', label: 'Jugadores' },
  { value: 'rival', label: 'Rival' },
  { value: 'avanzadas', label: 'Avanzadas' },
  { value: 'quintetos', label: 'Quintetos' },
  { value: 'tiro', label: 'Tiro' },
] as const;
type Tab = (typeof TABS)[number]['value'];

const OUTCOME_TEXT = { victoria: 'Victoria', derrota: 'Derrota', empate: 'Empate' } as const;

/**
 * Funcionalidad 4 — Resumen del partido terminado: marcador, parciales, análisis automático,
 * gráficas (anillos de tiro, reparto de puntos, comparativa, anotadores), box score propio y del
 * rival, avanzadas, quintetos y mapa de tiro. Desde aquí: jugada a jugada,
 * PDF, imagen para redes, vídeo, reabrir y borrar.
 */
export default function ResumenPartido() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team } = useCurrentTeam();
  const [data, setData] = useState<LoadedMatch | null>(null);
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [season, setSeason] = useState<PlayedMatch[]>([]);
  const [tab, setTab] = useState<Tab>('resumen');
  const [sharing, setSharing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      let active = true;
      (async () => {
        const loaded = await loadMatchStats(db, id);
        if (!active) return;
        if (!loaded) {
          router.back();
          return;
        }
        const [sq, played] = await Promise.all([getMatchSquad(db, id), loadPlayedMatches(db, loaded.match.season_id)]);
        if (!active) return;
        setData(loaded);
        setSquad(sq);
        setSeason(played);
      })();
      return () => {
        active = false;
      };
    }, [db, id]),
  );

  if (!data || !team) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const { match, stats } = data;
  const enabled = matchStats(match);
  const names: Record<string, string> = Object.fromEntries(squad.map((p) => [p.player_id, playerShortName(p)]));
  const name = (pid: string) => names[pid] ?? 'Jugador';
  const outcome = matchOutcome(stats.us.pts, stats.them.pts);
  const insights: Insight[] = analyzeMatch({
    stats,
    enabled,
    opponentMode: match.opponent_mode,
    periods: match.periods,
    names,
    starters: squad.filter((p) => p.is_starter).map((p) => p.player_id),
    season,
  });
  const adv = computeAdvanced(stats.us, stats.them, enabled, match.opponent_mode);
  const topics = topicsToWork(insights);
  const best = standouts(stats, names, match.opponent_mode);

  const playerRows: BoxRow[] = squad.map((p) => ({
    key: p.player_id,
    label: `${p.number} ${playerShortName(p)}`,
    sublabel: p.is_starter ? 'Titular' : undefined,
    box: stats.players[p.player_id] ?? emptyBox(),
    onPress: () => router.push({ pathname: '/jugador/[id]', params: { id: p.player_id } }),
  }));
  const oppRows: BoxRow[] = Object.entries(stats.opponents)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([n, box]) => ({ key: n, label: `#${n}`, box }));

  const confirmDelete = () =>
    Alert.alert('Borrar partido', 'Se borrarán el partido y todas sus jugadas. No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await deleteMatch(db, match.id);
          router.back();
        },
      },
    ]);

  const reopen = () =>
    Alert.alert('Reabrir partido', 'Volverá a estar «en juego» para seguir registrando o corrigiendo en directo.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Reabrir',
        onPress: async () => {
          await reopenMatch(db, match.id);
          router.replace({ pathname: '/partido/directo/[id]', params: { id: match.id } });
        },
      },
    ]);

  const pdf = async () => {
    setSharing(true);
    try {
      await shareMatchPdf({ team, match, stats, squad, enabled, insights });
    } catch (e) {
      console.error('[Resumen] PDF', e);
      Alert.alert('No se ha podido crear el PDF', 'Inténtalo de nuevo.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <Screen>
      {/* --- Marcador --- */}
      <View style={styles.hero}>
        <Text style={styles.meta}>
          {formatMatchDate(match.date)}
          {match.time ? ` · ${match.time}` : ''} · {match.is_home ? 'Local' : 'Visitante'} · {matchTypeLabel(match.match_type)}
        </Text>
        <View style={styles.scoreRow}>
          <View style={styles.side}>
            <Text style={styles.teamName} numberOfLines={2}>
              {team.name}
            </Text>
            <Text style={styles.score}>{stats.us.pts}</Text>
          </View>
          <Text style={styles.dash}>–</Text>
          <View style={styles.side}>
            <Text style={styles.teamName} numberOfLines={2}>
              {match.opponent}
            </Text>
            <Text style={styles.score}>{stats.them.pts}</Text>
          </View>
        </View>
        {outcome && (
          <Text style={[styles.outcome, { color: outcome === 'victoria' ? COLORS.success : outcome === 'derrota' ? COLORS.danger : COLORS.textMuted }]}>
            {OUTCOME_TEXT[outcome]}
          </Text>
        )}
      </View>

      {match.status !== 'finalizado' && <Notice variant="warning">Este partido aún está en juego.</Notice>}

      <PeriodTable periods={stats.periodScores} labels={(p) => periodLabel(p, match.periods)} usName={team.name} themName={match.opponent} />

      <ChipGroup options={TABS} value={tab} onChange={(v) => v && setTab(v)} />

      {tab === 'resumen' && (
        <>
          <Block title="Análisis">
            <InsightList insights={insights} />
          </Block>
          {topics.length > 0 && (
            <Block title="Para trabajar en los entrenamientos">
              <Text style={styles.text}>{topics.map((t) => TOPIC_LABELS[t]).join(', ')}</Text>
              <Row icon="barbell-outline" label="Ver ejercicios recomendados" onPress={() => router.push({ pathname: '/entrenamientos/ejercicios', params: { temas: topics.join(',') } })} />
            </Block>
          )}
          {(best.us || best.them) && (
            <Block title="Jugador destacado (valoración)">
              <StatGrid>
                {best.us && <StatTile label={`${best.us.name} · ${best.us.pts} pts`} value={best.us.val} />}
                {best.them && <StatTile label={`${match.opponent} ${best.them.name} · ${best.them.pts} pts`} value={best.them.val} />}
              </StatGrid>
            </Block>
          )}
          <Block title="Porcentajes de tiro">
            <ShootingRings box={stats.us} rival={match.opponent_mode === 'marcador' ? null : stats.them} />
          </Block>
          <Block title="De dónde salen los puntos">
            <PointsSplitBar box={stats.us} />
          </Block>
          {match.opponent_mode !== 'marcador' && (
            <Block title={`Comparativa con ${match.opponent}`}>
              <CompareBars rows={compareRows(stats.us, stats.them, enabled, match.opponent_mode)} usName={team.name} themName={match.opponent} />
            </Block>
          )}
          <Block title="Anotadores">
            <RankedBars items={topScorers(stats.players, name)} />
          </Block>
          <Block title="El partido">
            <StatGrid>
              <StatTile label="Mayor ventaja" value={stats.largestLead.us} />
              <StatTile label="Máx. desventaja" value={stats.largestLead.them} />
              <StatTile label="Mejor parcial" value={`${stats.biggestRun.us}-0`} />
              <StatTile label="Peor parcial" value={`0-${stats.biggestRun.them}`} />
              <StatTile label="Cambios líder" value={stats.leadChanges} />
              <StatTile label="% Tiro" value={pct(fgm(stats.us), fga(stats.us)) ?? '—'} />
              {enabled.includes('reb_of') && enabled.includes('reb_def') && <StatTile label="Rebotes" value={`${reb(stats.us)}-${reb(stats.them)}`} />}
              {enabled.includes('tov') && <StatTile label="Pérdidas" value={`${stats.us.tov}-${stats.them.tov}`} />}
            </StatGrid>
          </Block>
          <Block title="Evolución del marcador">
            <LeadChart flow={stats.scoreFlow} />
          </Block>
        </>
      )}

      {tab === 'jugadores' && (
        <BoxScoreTable rows={playerRows} total={{ key: 'total', label: 'Equipo', box: stats.us }} enabled={enabled} />
      )}

      {tab === 'rival' &&
        (match.opponent_mode === 'marcador' ? (
          <Notice variant="info">Del rival solo se registró el marcador.</Notice>
        ) : (
          <BoxScoreTable
            rows={match.opponent_mode === 'jugadores' ? oppRows : []}
            total={{ key: 'total', label: match.opponent, box: stats.them }}
            enabled={enabled}
            forOpponent
          />
        ))}

      {tab === 'avanzadas' && (
        <>
          <StatGrid>
            <StatTile label="Posesiones" value={adv.possUs} />
            <StatTile label="ORtg" value={adv.ortg} />
            <StatTile label="DRtg" value={adv.drtg} />
            <StatTile label="Net" value={adv.net} />
            <StatTile label="eFG%" value={adv.efg} />
            <StatTile label="TS%" value={adv.ts} />
            <StatTile label="eFG% rival" value={adv.oppEfg} />
            <StatTile label="% Reb. of." value={adv.orbPct} />
            <StatTile label="Ast/Pér" value={adv.astTov} />
          </StatGrid>
          <Text style={styles.small}>
            ORtg/DRtg: puntos anotados/encajados por cada 100 posesiones. eFG%: tiro efectivo (el triple vale 1,5). TS%:
            acierto real contando tiros libres. «—» = no se puede calcular con lo que se registró.
          </Text>
        </>
      )}

      {tab === 'quintetos' && <LineupList lineups={stats.lineups} name={name} />}

      {tab === 'tiro' && (
        <ShotChart
          shots={stats.shots.filter((s) => s.team === 'us')}
          filters={squad
            .filter((p) => stats.shots.some((s) => s.playerId === p.player_id))
            .map((p) => ({ value: p.player_id, label: `${p.number}`, match: (s) => s.playerId === p.player_id }))}
        />
      )}

      <Section title="Más">
        <Row icon="list-outline" label="Jugada a jugada" description="Repasar y corregir jugadas" onPress={() => router.push({ pathname: '/partido/jugadas/[id]', params: { id: match.id } })} />
        <Row icon="image-outline" label="Imagen del resultado" description="Para redes sociales o WhatsApp" onPress={() => router.push({ pathname: '/partido/imagen/[id]', params: { id: match.id } })} />
        <Row icon="document-text-outline" label={sharing ? 'Creando PDF…' : 'Informe PDF del partido'} onPress={pdf} disabled={sharing} />
        <Row icon="videocam-outline" label="Vídeo del partido" description={match.video_url ? 'Enlazado' : 'Enlazar y sincronizar'} onPress={() => router.push({ pathname: '/partido/video/[id]', params: { id: match.id } })} />
        <Row icon="play-circle-outline" label="Reabrir el partido" onPress={reopen} />
        <Row icon="trash-outline" label="Borrar partido" danger onPress={confirmDelete} />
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
  hero: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  side: {
    flex: 1,
    alignItems: 'center',
  },
  teamName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  score: {
    color: COLORS.text,
    fontSize: 48,
    fontWeight: '900',
  },
  dash: {
    color: COLORS.textMuted,
    fontSize: 32,
    fontWeight: '300',
  },
  outcome: {
    fontSize: 16,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  text: {
    color: COLORS.text,
    fontSize: 15,
  },
  small: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
});
