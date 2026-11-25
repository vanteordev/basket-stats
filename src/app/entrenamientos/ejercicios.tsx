import { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Screen from '@/components/Screen';
import SmallButton from '@/components/SmallButton';
import { ChipGroup, Field } from '@/components/form';
import { TOPIC_LABELS, type Topic } from '@/lib/stats/analysis';
import DrillCard from '@/components/training/DrillCard';
import KitPicker, { useKit } from '@/components/training/KitPicker';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { PHASE_LABELS, type Phase } from '@/lib/training/drills';
import { filterDrills, recommendDrills } from '@/lib/training/planner';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

const TOPIC_OPTIONS = (Object.keys(TOPIC_LABELS) as Topic[]).map((t) => ({ value: t, label: TOPIC_LABELS[t] }));
const PHASE_OPTIONS = (Object.keys(PHASE_LABELS) as Phase[]).map((p) => ({ value: p, label: PHASE_LABELS[p] }));
const DURATION_OPTIONS = [
  { value: '10', label: '≤ 10 min' },
  { value: '15', label: '≤ 15 min' },
] as const;

/**
 * Biblioteca de ejercicios filtrable por nº de jugadores, fase, objetivo, duración y material
 * disponible (se recuerda por equipo).
 * Con `?temas=rebote,perdidas` (desde el análisis) muestra primero los recomendados.
 */
export default function Ejercicios() {
  const { temas } = useLocalSearchParams<{ temas?: string }>();
  const recommendedTopics = (temas ?? '').split(',').filter((t): t is Topic => t in TOPIC_LABELS);
  const [players, setPlayers] = useState<number | null>(null);
  const [topic, setTopic] = useState<Topic | null>(recommendedTopics[0] ?? null);
  const [maxMinutes, setMaxMinutes] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase | null>(null);
  const { team } = useCurrentTeam();
  const [kit, setKit] = useKit(team?.id);

  const list = filterDrills({ players, topic, phase, kit, maxMinutes: maxMinutes ? Number(maxMinutes) : null });
  const recommended = recommendedTopics.length > 0 ? recommendDrills(recommendedTopics, players, undefined, kit).slice(0, 4) : [];

  return (
    <Screen>
      {recommended.length > 0 && (
        <View style={styles.block}>
          <Text style={styles.title}>Recomendados según el análisis</Text>
          <Text style={styles.muted}>{recommendedTopics.map((t) => TOPIC_LABELS[t]).join(', ')}</Text>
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
      <Field label="Fase">
        <ChipGroup options={PHASE_OPTIONS} value={phase} onChange={setPhase} allowDeselect />
      </Field>
      <Field label="Objetivo">
        <ChipGroup options={TOPIC_OPTIONS} value={topic} onChange={setTopic} allowDeselect />
      </Field>
      <Field label="Duración">
        <ChipGroup options={DURATION_OPTIONS} value={maxMinutes as '10' | '15' | null} onChange={setMaxMinutes} allowDeselect />
      </Field>
      <KitPicker kit={kit} onChange={setKit} />

      <Text style={styles.title}>
        {list.length} {list.length === 1 ? 'ejercicio' : 'ejercicios'}
      </Text>
      {list.map((d) => (
        <DrillCard key={d.id} drill={d} />
      ))}
    </Screen>
  );
}

const styles = createStyles({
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
