import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import EmptyState from '@/components/EmptyState';
import MatchCard from '@/components/MatchCard';
import PrimaryButton from '@/components/PrimaryButton';
import TabScreen from '@/components/TabScreen';
import { ChipGroup } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { listMatches, type Match } from '@/db/matches';
import { listSeasons, type SeasonListItem } from '@/db/teams';
import { matchOutcome } from '@/lib/matchRules';
import { goToNewMatch } from '@/lib/subscription';
import { COLORS, createStyles, SPACING } from '@/theme';

const FILTERS = [
  { value: 'todos', label: 'Todos' },
  { value: 'pendientes', label: 'Pendientes' },
  { value: 'jugados', label: 'Jugados' },
] as const;
type Filter = (typeof FILTERS)[number]['value'];

/**
 * Pantalla 4 — Lista de partidos de la temporada.
 * - Selector de temporada (si hay más de una) y filtro Todos / Pendientes / Jugados.
 * - Balance de victorias y derrotas.
 * - Partido pendiente → su preparación. Partido jugado → resumen (pendiente).
 */
export default function Partidos() {
  const db = useSQLiteContext();
  const { team, season, selectSeason } = useCurrentTeam();
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [seasons, setSeasons] = useState<SeasonListItem[]>([]);
  const [filter, setFilter] = useState<Filter>('todos');

  useFocusEffect(
    useCallback(() => {
      if (!team || !season) return;
      let active = true;
      Promise.all([listMatches(db, season.id), listSeasons(db, team.id)]).then(([m, s]) => {
        if (!active) return;
        setMatches(m);
        setSeasons(s);
      });
      return () => {
        active = false;
      };
    }, [db, team, season]),
  );

  if (!team || !season) return null;

  const played = (matches ?? []).filter((m) => m.status === 'finalizado');
  const wins = played.filter((m) => matchOutcome(m.our_score, m.their_score) === 'victoria').length;
  const losses = played.filter((m) => matchOutcome(m.our_score, m.their_score) === 'derrota').length;

  const visible = (matches ?? []).filter((m) =>
    filter === 'todos' ? true : filter === 'jugados' ? m.status === 'finalizado' : m.status !== 'finalizado',
  );

  const open = (m: Match) => {
    if (m.status === 'finalizado') router.push({ pathname: '/partido/[id]', params: { id: m.id } });
    else if (m.status === 'en_juego') router.push({ pathname: '/partido/directo/[id]', params: { id: m.id } });
    else router.push({ pathname: '/partido/preparar', params: { id: m.id } });
  };

  return (
    <TabScreen title="Partidos">
      <View style={styles.content}>
        <View>
          <Text style={styles.title}>Partidos {season.name}</Text>
          <Text style={styles.subtitle}>
            {played.length} jugados · {wins} V – {losses} D
          </Text>
        </View>

        {seasons.length > 1 && (
          <ChipGroup
            options={seasons.map((s) => ({ value: s.id, label: s.name }))}
            value={season.id}
            onChange={(id) => id && selectSeason(id)}
          />
        )}

        <PrimaryButton label="Nuevo partido" icon="add" onPress={() => goToNewMatch(db)} />

        <ChipGroup options={FILTERS} value={filter} onChange={(f) => f && setFilter(f)} />

        {matches && visible.length === 0 && (
          <EmptyState
            icon="basketball-outline"
            title={matches.length === 0 ? 'Todavía no hay partidos' : 'No hay partidos con este filtro'}
            text={
              matches.length === 0
                ? 'Prepara tu primer partido: rival, convocatoria y quinteto inicial. Puedes dejarlo preparado y empezarlo el día del partido.'
                : undefined
            }
          />
        )}

        <View style={styles.list}>
          {visible.map((m) => (
            <MatchCard key={m.id} match={m} onPress={() => open(m)} />
          ))}
        </View>

        {played.length > 0 && (
          <Pressable onPress={() => router.navigate('/estadisticas')} accessibilityRole="link">
            <Text style={styles.link}>Ver estadísticas de la temporada ›</Text>
          </Pressable>
        )}
      </View>
    </TabScreen>
  );
}

const styles = createStyles({
  content: {
    gap: SPACING.lg,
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
    gap: SPACING.sm,
  },
  link: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '700',
  },
});
