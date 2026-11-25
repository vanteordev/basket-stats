import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { matchTypeLabel, type Match } from '@/db/matches';
import { formatMatchDate } from '@/lib/dates';
import { matchOutcome } from '@/lib/matchRules';
import { COLORS, RADIUS, SPACING } from '@/theme';

const OUTCOME = {
  victoria: { label: 'V', color: COLORS.success },
  derrota: { label: 'D', color: COLORS.danger },
  empate: { label: 'E', color: COLORS.textMuted },
} as const;

/** Tarjeta de un partido en listas (Partidos, Inicio) */
export default function MatchCard({ match, onPress }: { match: Match; onPress: () => void }) {
  const outcome = matchOutcome(match.our_score, match.their_score);
  const when = [formatMatchDate(match.date), match.time].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Partido contra ${match.opponent}`}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: COLORS.surfacePressed }]}
    >
      <View style={styles.flex}>
        <Text style={styles.when}>{when}</Text>
        <Text style={styles.opponent} numberOfLines={1}>
          {match.is_home ? 'vs' : '@'} {match.opponent}
        </Text>
        <Text style={styles.meta}>
          {match.is_home ? 'Local' : 'Visitante'} · {matchTypeLabel(match.match_type)}
        </Text>
      </View>

      {match.status === 'finalizado' && outcome ? (
        <View style={styles.result}>
          <Text style={[styles.outcome, { color: OUTCOME[outcome].color }]}>{OUTCOME[outcome].label}</Text>
          <Text style={styles.score}>
            {match.our_score}–{match.their_score}
          </Text>
        </View>
      ) : (
        <View style={[styles.pill, match.status === 'en_juego' && { borderColor: COLORS.danger }]}>
          <Text style={styles.pillText}>{match.status === 'en_juego' ? 'En juego' : 'Pendiente'}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  when: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  opponent: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  result: {
    alignItems: 'center',
  },
  outcome: {
    fontSize: 16,
    fontWeight: '900',
  },
  score: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  pill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  pillText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
});
