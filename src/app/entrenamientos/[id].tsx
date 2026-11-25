import { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Screen from '@/components/Screen';
import SmallButton from '@/components/SmallButton';
import { StatGrid, StatTile } from '@/components/StatTile';
import { deleteTraining, getTraining, trainingPlan, type Training } from '@/db/trainings';
import { formatMatchDate } from '@/lib/dates';
import { drillById } from '@/lib/training/drills';
import { planMinutes } from '@/lib/training/planner';
import DrillCard from '@/components/training/DrillCard';
import { COLORS, createStyles } from '@/theme';

/** Entrenamiento guardado: ejercicios en orden con sus minutos */
export default function Entrenamiento() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [training, setTraining] = useState<Training | null>(null);

  useEffect(() => {
    if (id) getTraining(db, id).then(setTraining);
  }, [db, id]);

  if (!training) return null;
  const plan = trainingPlan(training);

  const remove = () =>
    Alert.alert('Borrar entrenamiento', '¿Seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await deleteTraining(db, training.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: formatMatchDate(training.date) }} />
      <StatGrid>
        <StatTile label="Jugadores" value={training.attendance} />
        <StatTile label="Minutos" value={`${planMinutes(plan)}/${training.duration_min}`} />
        <StatTile label="Ejercicios" value={plan.length} />
      </StatGrid>
      {plan.map((p, i) => {
        const d = drillById(p.drillId);
        return d ? <DrillCard key={`${p.drillId}-${i}`} drill={d} minutes={p.minutes} /> : null;
      })}
      {training.notes && <Text style={styles.notes}>{training.notes}</Text>}
      <SmallButton label="Borrar entrenamiento" icon="trash-outline" variant="danger" onPress={remove} />
    </Screen>
  );
}

const styles = createStyles({
  notes: {
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 22,
  },
});
