import { Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import Notice from '@/components/Notice';
import Screen from '@/components/Screen';
import { StatGrid, StatTile } from '@/components/StatTile';
import { TOPIC_LABELS } from '@/lib/stats/analysis';
import { drillById, PHASE_LABELS } from '@/lib/training/drills';
import { BALL_NEED_TEXT, needLabel } from '@/lib/training/equipment';
import { COLORS, createStyles, SPACING } from '@/theme';

/** Detalle de un ejercicio de la biblioteca */
export default function Ejercicio() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const drill = id ? drillById(id) : null;

  if (!drill) {
    return (
      <Screen>
        <Notice variant="warning">Ejercicio no encontrado.</Notice>
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: drill.name }} />
      <Text style={styles.title}>{drill.name}</Text>
      <Text style={styles.text}>{drill.description}</Text>
      <StatGrid>
        <StatTile label="Minutos" value={drill.minutes} />
        <StatTile label="Jugadores" value={`${drill.minPlayers}${drill.maxPlayers ? `–${drill.maxPlayers}` : '+'}`} />
        <StatTile label="Fase" value={PHASE_LABELS[drill.phase].split(' ')[0]} />
      </StatGrid>
      {drill.topics.length > 0 && <Text style={styles.topics}>Objetivos: {drill.topics.map((t) => TOPIC_LABELS[t]).join(', ')}</Text>}
      <Text style={styles.section}>Material</Text>
      <Text style={styles.text}>{drill.material}</Text>
      <Text style={styles.muted}>
        {[BALL_NEED_TEXT[drill.balls ?? 'few'], ...(drill.equipment ?? []).map(needLabel)].join(' · ')}
      </Text>
      <Text style={styles.section}>Cómo se hace</Text>
      <View style={styles.list}>
        {drill.steps.map((s, i) => (
          <Text key={i} style={styles.text}>
            {i + 1}. {s}
          </Text>
        ))}
      </View>
      <Text style={styles.section}>Claves para el entrenador</Text>
      <View style={styles.list}>
        {drill.coachingPoints.map((s, i) => (
          <Text key={i} style={styles.text}>
            • {s}
          </Text>
        ))}
      </View>
      {drill.source && (
        <>
          <Text style={styles.section}>Fuente</Text>
          <Text style={styles.muted}>Basado en {drill.source}.</Text>
        </>
      )}
    </Screen>
  );
}

const styles = createStyles({
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  text: {
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 22,
  },
  topics: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: SPACING.sm,
  },
  list: {
    gap: SPACING.xs,
  },
  muted: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
});
