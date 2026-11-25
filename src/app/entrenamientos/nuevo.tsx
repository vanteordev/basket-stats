import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import SmallButton from '@/components/SmallButton';
import { ChipGroup, Field, TextField } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { listRoster } from '@/db/players';
import { loadPlayedMatches } from '@/db/stats';
import { createTraining } from '@/db/trainings';
import { formatDisplayDate, maskDateInput, parseDisplayDate, toIsoDate } from '@/lib/dates';
import { analyzeSeason, TOPIC_LABELS, topicsToWork, type Topic } from '@/lib/stats/analysis';
import { commonStats, seasonOpponentMode } from '@/lib/stats/season';
import { DRILLS, drillById } from '@/lib/training/drills';
import { fitsPlayers, planMinutes, planSession, type PlanItem } from '@/lib/training/planner';
import DrillCard from '@/components/training/DrillCard';
import KitPicker, { useKit } from '@/components/training/KitPicker';
import { canDoWithKit } from '@/lib/training/equipment';
import { COLORS, createStyles, SPACING } from '@/theme';

const DURATIONS = [
  { value: '60', label: '60 min' },
  { value: '75', label: '75 min' },
  { value: '90', label: '90 min' },
  { value: '120', label: '120 min' },
] as const;
const TOPIC_OPTIONS = (Object.keys(TOPIC_LABELS) as Topic[]).map((t) => ({ value: t, label: TOPIC_LABELS[t] }));

/**
 * Planificador de entrenamientos según asistencia: con cuántos jugadores, cuánto dura, qué material
 * hay y qué se quiere trabajar (precargado con lo que detecta el análisis de la temporada), propone una sesión
 * que se puede retocar y guardar.
 */
export default function NuevoEntrenamiento() {
  const db = useSQLiteContext();
  const { team, season } = useCurrentTeam();
  const [date, setDate] = useState(formatDisplayDate(toIsoDate()));
  const [attendance, setAttendance] = useState(10);
  const [duration, setDuration] = useState<'60' | '75' | '90' | '120'>('90');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [plan, setPlan] = useState<PlanItem[] | null>(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seed, setSeed] = useState(0);
  const [kit, setKit] = useKit(team?.id);

  // Precargar asistencia (plantilla) y objetivos (análisis de la temporada)
  useEffect(() => {
    if (!season) return;
    Promise.all([listRoster(db, season.id), loadPlayedMatches(db, season.id)]).then(([roster, matches]) => {
      if (roster.length > 0) setAttendance(roster.length);
      if (matches.length > 0) {
        const insights = analyzeSeason({ matches, enabled: commonStats(matches), opponentMode: seasonOpponentMode(matches), periods: 4, names: {} });
        setTopics(topicsToWork(insights).slice(0, 3));
      }
    });
  }, [db, season]);

  if (!team) return null;

  const toggleTopic = (t: Topic) => setTopics((list) => (list.includes(t) ? list.filter((x) => x !== t) : [...list, t]));
  const generate = () => {
    setPlan(planSession({ attendance, durationMin: Number(duration), topics, kit, seed: 0 }));
    setSeed(0);
  };
  /** Otra combinación con los mismos datos */
  const regenerate = () => {
    const next = seed + 1;
    setSeed(next);
    setPlan(planSession({ attendance, durationMin: Number(duration), topics, kit, seed: next }));
  };
  const remove = (i: number) => setPlan((p) => (p ? p.filter((_, idx) => idx !== i) : p));
  const move = (i: number, dir: -1 | 1) =>
    setPlan((p) => {
      if (!p) return p;
      const j = i + dir;
      if (j < 0 || j >= p.length) return p;
      const copy = [...p];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  const addable = DRILLS.filter((d) => fitsPlayers(d, attendance) && canDoWithKit(d, kit) && !plan?.some((p) => p.drillId === d.id));

  const save = async () => {
    const iso = parseDisplayDate(date);
    if (!iso) return setError('Fecha no válida (dd/mm/aaaa).');
    if (!plan || plan.length === 0) return setError('Genera o añade al menos un ejercicio.');
    setSaving(true);
    const id = await createTraining(db, team.id, { date: iso, attendance, durationMin: Number(duration), plan, notes });
    router.replace({ pathname: '/entrenamientos/[id]', params: { id } });
  };

  return (
    <Screen footer={plan ? <PrimaryButton label="Guardar entrenamiento" onPress={save} loading={saving} /> : <PrimaryButton label="Proponer entrenamiento" onPress={generate} />}>
      <Field label="Fecha">
        <TextField value={date} onChangeText={(t) => setDate(maskDateInput(t))} keyboardType="number-pad" maxLength={10} />
      </Field>
      <Field label="Jugadores que vienen">
        <View style={styles.stepper}>
          <SmallButton label="−" onPress={() => setAttendance((a) => Math.max(1, a - 1))} />
          <Text style={styles.stepperValue}>{attendance}</Text>
          <SmallButton label="＋" onPress={() => setAttendance((a) => Math.min(30, a + 1))} />
        </View>
      </Field>
      <Field label="Duración">
        <ChipGroup options={DURATIONS} value={duration} onChange={(v) => v && setDuration(v)} />
      </Field>
      <KitPicker kit={kit} onChange={setKit} />
      <Field label="Qué quieres trabajar" hint="Precargado con los puntos débiles del análisis de la temporada">
        <View style={styles.topics}>
          {TOPIC_OPTIONS.map((o) => (
            <SmallButton
              key={o.value}
              label={o.label}
              icon={topics.includes(o.value) ? 'checkmark' : undefined}
              onPress={() => toggleTopic(o.value)}
            />
          ))}
        </View>
      </Field>

      {plan && (
        <>
          <View style={styles.planHead}>
            <Text style={styles.title}>Plan · {planMinutes(plan)} de {duration} min</Text>
            <SmallButton label="Otra propuesta" icon="refresh" onPress={regenerate} />
          </View>
          {plan.length === 0 && <Notice variant="warning">No hay ejercicios que encajen. Prueba con otra duración o asistencia.</Notice>}
          {plan.map((item, i) => {
            const d = drillById(item.drillId);
            if (!d) return null;
            return (
              <DrillCard
                key={item.drillId}
                drill={d}
                minutes={item.minutes}
                right={
                  <View style={styles.itemActions}>
                    <Pressable onPress={() => move(i, -1)} hitSlop={6} accessibilityLabel="Subir">
                      <Ionicons name="chevron-up" size={22} color={COLORS.textMuted} />
                    </Pressable>
                    <Pressable onPress={() => move(i, 1)} hitSlop={6} accessibilityLabel="Bajar">
                      <Ionicons name="chevron-down" size={22} color={COLORS.textMuted} />
                    </Pressable>
                    <Pressable onPress={() => remove(i)} hitSlop={6} accessibilityLabel="Quitar">
                      <Ionicons name="close" size={22} color={COLORS.danger} />
                    </Pressable>
                  </View>
                }
              />
            );
          })}
          {addable.length > 0 && (
            <Field label="Añadir ejercicio">
              <View style={styles.topics}>
                {addable.slice(0, 12).map((d) => (
                  <SmallButton key={d.id} label={`＋ ${d.name}`} onPress={() => setPlan((p) => [...(p ?? []), { drillId: d.id, minutes: d.minutes }])} />
                ))}
              </View>
            </Field>
          )}
          <Field label="Notas">
            <TextField value={notes} onChangeText={setNotes} placeholder="Opcional" multiline maxLength={500} />
          </Field>
        </>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
    </Screen>
  );
}

const styles = createStyles({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  stepperValue: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
    minWidth: 48,
    textAlign: 'center',
  },
  topics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  planHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
  },
  itemActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  error: {
    color: COLORS.danger,
    fontWeight: '600',
  },
});
