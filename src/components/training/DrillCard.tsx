import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TOPIC_LABELS } from '@/lib/stats/analysis';
import { PHASE_LABELS, type Drill } from '@/lib/training/drills';
import { needLabel } from '@/lib/training/equipment';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/** Tarjeta de ejercicio (biblioteca y planificador). Tocar = ver el detalle. */
export default function DrillCard({ drill, minutes, right }: { drill: Drill; minutes?: number; right?: React.ReactNode }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/entrenamientos/ejercicio/[id]', params: { id: drill.id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.flex}>
        <Text style={styles.name}>{drill.name}</Text>
        <Text style={styles.muted}>
          {PHASE_LABELS[drill.phase]} · {minutes ?? drill.minutes} min · {drill.minPlayers}
          {drill.maxPlayers ? `–${drill.maxPlayers}` : '+'} jugadores
        </Text>
        {drill.topics.length > 0 && <Text style={styles.topics}>{drill.topics.map((t) => TOPIC_LABELS[t]).join(', ')}</Text>}
        {drill.equipment && drill.equipment.length > 0 && <Text style={styles.muted}>Material: {drill.equipment.map(needLabel).join(', ')}</Text>}
      </View>
      {right ?? <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />}
    </Pressable>
  );
}

const styles = createStyles({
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
  muted: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  topics: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});
