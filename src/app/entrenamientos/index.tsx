import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import EmptyState from '@/components/EmptyState';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { Row, Section } from '@/components/SettingsList';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { listTrainings, trainingPlan, type Training } from '@/db/trainings';
import { formatMatchDate } from '@/lib/dates';
import { COLORS, RADIUS, SPACING } from '@/theme';

/** v2 (funcionalidad 14) — Entrenamientos: planificados + acceso a la biblioteca de ejercicios. */
export default function Entrenamientos() {
  const db = useSQLiteContext();
  const { team } = useCurrentTeam();
  const [list, setList] = useState<Training[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (team) listTrainings(db, team.id).then(setList);
    }, [db, team]),
  );

  return (
    <Screen footer={<PrimaryButton label="＋ Planificar entrenamiento" onPress={() => router.push('/entrenamientos/nuevo')} />}>
      <Section>
        <Row icon="library-outline" label="Biblioteca de ejercicios" description="Filtra por jugadores, objetivo y duración" onPress={() => router.push('/entrenamientos/ejercicios')} />
      </Section>
      <Text style={styles.title}>Entrenamientos guardados</Text>
      {list && list.length === 0 && (
        <EmptyState icon="barbell-outline" title="Ninguno todavía" text="Indica cuántos jugadores vienen, cuánto dura y qué quieres trabajar, y la app te propone el entrenamiento." />
      )}
      {list?.map((t) => (
        <Pressable
          key={t.id}
          onPress={() => router.push({ pathname: '/entrenamientos/[id]', params: { id: t.id } })}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
        >
          <View style={styles.flex}>
            <Text style={styles.date}>{formatMatchDate(t.date)}</Text>
            <Text style={styles.meta}>
              {t.attendance} jugadores · {t.duration_min} min · {trainingPlan(t).length} ejercicios
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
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
  date: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
});
