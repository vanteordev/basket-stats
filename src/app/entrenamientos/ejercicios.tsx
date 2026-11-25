import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Notice from '@/components/Notice';
import Screen from '@/components/Screen';
import SmallButton from '@/components/SmallButton';
import { ChipGroup, Field } from '@/components/form';
import { TOPIC_LABELS, type Topic } from '@/lib/stats/analysis';
import DrillCard from '@/components/training/DrillCard';
import { filterDrills, recommendDrills } from '@/lib/training/planner';
import { COLORS, RADIUS, SPACING } from '@/theme';

const TOPIC_OPTIONS = (Object.keys(TOPIC_LABELS) as Topic[]).map((t) => ({ value: t, label: TOPIC_LABELS[t] }));
const DURATION_OPTIONS = [
  { value: '10', label: '≤ 10 min' },
  { value: '15', label: '≤ 15 min' },
] as const;

/**
 * Biblioteca de ejercicios filtrable por nº de jugadores, objetivo y duración.
 * Con `?temas=rebote,perdidas` (desde el análisis) muestra primero los recomendados.
 */
export default function Ejercicios() {
  const { temas } = useLocalSearchParams<{ temas?: string }>();
  const recommendedTopics = (temas ?? '').split(',').filter((t): t is Topic => t in TOPIC_LABELS);
  const [players, setPlayers] = useState<number | null>(null);
  const [topic, setTopic] = useState<Topic | null>(recommendedTopics[0] ?? null);
  const [maxMinutes, setMaxMinutes] = useState<string | null>(null);

  const list = filterDrills({ players, topic, maxMinutes: maxMinutes ? Number(maxMinutes) : null });
  const recommended = recommendedTopics.length > 0 ? recommendDrills(recommendedTopics, players).slice(0, 4) : [];

  return (
    <Screen>
      <Notice variant="soon">Ejercicios de ejemplo pendientes de revisar por el entrenador. Se irán ampliando.</Notice>

      {recommended.length > 0 && (
        <View style={styles.block}>
          <Text style={styles.title}>Recomendados según el análisis</Text>
          <Text style={styles.muted}>{recommendedTopics.map((t) => TOPIC_LABELS[t]).join(' · ')}</Text>
          {recommended.map((d) => (
            <DrillCard key={d.id} drill={d} />
          ))}
        </View>
      )}

      <Field label="Jugadores en el entrenamiento">
        <View style={styles.stepper}>
          <SmallButton label="−" onPress={() => setPlayers((p) => (p && p > 1 ? p - 1 : null))} />
          <Text style={styles.stepperValue}>{players ?? 'Todos'}</Text>
          <SmallButton label="＋" onPress={() => setPlayers((p) => Math.min(30, (p ?? 0) + 1))} />
        </View>
      </Field>
      <Field label="Objetivo">
        <ChipGroup options={TOPIC_OPTIONS} value={topic} onChange={setTopic} allowDeselect />
      </Field>
      <Field label="Duración">
        <ChipGroup options={DURATION_OPTIONS} value={maxMinutes as '10' | '15' | null} onChange={setMaxMinutes} allowDeselect />
      </Field>

      <Text style={styles.title}>
        {list.length} {list.length === 1 ? 'ejercicio' : 'ejercicios'}
      </Text>
      {list.map((d) => (
        <DrillCard key={d.id} drill={d} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: SPACING.sm,
  },
  title: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  muted: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  stepperValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    minWidth: 64,
    textAlign: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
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
  name: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  topics: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});
