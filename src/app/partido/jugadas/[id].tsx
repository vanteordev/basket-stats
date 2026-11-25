import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import PrimaryButton from '@/components/PrimaryButton';
import { ChipGroup, Field, TextField } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { addEvent, deleteEvent, listEvents, updateEvent } from '@/db/events';
import { getMatch, getMatchSquad, matchStats, type Match, type SquadPlayer } from '@/db/matches';
import { maskTimeInput } from '@/lib/dates';
import { EVENT_STAT, eventLabel, eventPoints, formatClock, isShot, lineupOf, periodLabel, type GameEvent, type Side, type StatEventType } from '@/lib/stats/events';
import { runningScore, seqForInsert } from '@/lib/stats/live';
import { playerShortName } from '@/lib/text';
import { COLORS, createStyles, MAX_CONTENT_WIDTH, RADIUS, SPACING } from '@/theme';

const FILTERS = [
  { value: 'todas', label: 'Todas' },
  { value: 'us', label: 'Nosotros' },
  { value: 'them', label: 'Rival' },
  { value: 'tiros', label: 'Tiros' },
  { value: 'cambios', label: 'Cambios' },
] as const;
type Filter = (typeof FILTERS)[number]['value'];

const TYPE_OPTIONS: { value: StatEventType; label: string }[] = [
  { value: 'fg2', label: 'Tiro de 2' },
  { value: 'fg3', label: 'Triple' },
  { value: 'ft', label: 'Tiro libre' },
  { value: 'reb_of', label: 'Reb. of.' },
  { value: 'reb_def', label: 'Reb. def.' },
  { value: 'ast', label: 'Asistencia' },
  { value: 'tov', label: 'Pérdida' },
  { value: 'stl', label: 'Recuperación' },
  { value: 'blk', label: 'Tapón' },
  { value: 'foul', label: 'Falta' },
  { value: 'foul_drawn', label: 'Falta recibida' },
  { value: 'timeout', label: 'Tiempo muerto' },
];

type Draft = {
  id: string | null; // null = jugada nueva
  team: Side;
  type: StatEventType;
  made: boolean;
  playerId: string | null;
  oppNumber: string;
  period: number;
  clock: string; // mm:ss
};

const clockText = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const parseClock = (t: string): number | null => {
  const m = /^(\d{1,2}):([0-5]\d)$/.exec(t.trim());
  return m ? (Number(m[1]) * 60 + Number(m[2])) * 1000 : null;
};

/**
 * Funcionalidad 5 — Repaso jugada a jugada: todas las jugadas con el marcador de cada momento,
 * filtros, corregir (jugador, tipo, anotado/fallado, momento), borrar y añadir jugadas olvidadas
 * en su sitio. Todo recalcula las estadísticas.
 */
export default function Jugadas() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team } = useCurrentTeam();
  const [match, setMatch] = useState<Match | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [filter, setFilter] = useState<Filter>('todas');
  const [playerFilter, setPlayerFilter] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const [m, evs, sq] = await Promise.all([getMatch(db, id), listEvents(db, id), getMatchSquad(db, id)]);
    setMatch(m);
    setEvents(evs);
    setSquad(sq);
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Marcador después de cada jugada
  const rows = useMemo(() => runningScore(events), [events]);

  if (!match || !team) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const enabled = matchStats(match);
  const names: Record<string, string> = Object.fromEntries(squad.map((p) => [p.player_id, `${p.number} ${playerShortName(p)}`]));
  const typeOptions = TYPE_OPTIONS.filter((t) => enabled.includes(EVENT_STAT[t.value]));

  const visible = rows
    .filter(({ e }) => e.type !== 'period_start')
    .filter(({ e }) => {
      if (filter === 'us') return e.team === 'us' && e.type !== 'lineup' && e.type !== 'period_end';
      if (filter === 'them') return e.team === 'them';
      if (filter === 'tiros') return isShot(e.type);
      if (filter === 'cambios') return e.type === 'lineup';
      return true;
    })
    .filter(({ e }) => !playerFilter || e.player_id === playerFilter || (e.type === 'lineup' && lineupOf(e).includes(playerFilter)))
    .reverse(); // la más reciente arriba

  const who = (e: GameEvent) => {
    if (e.type === 'lineup') return lineupOf(e).map((pid) => names[pid]?.split(' ')[0] ?? '?').join(', ');
    if (e.type === 'period_end') return '';
    if (e.team === 'us') return e.player_id ? names[e.player_id] ?? 'Jugador borrado' : team.name;
    return `${match.opponent}${e.opp_number ? ` #${e.opp_number}` : ''}`;
  };

  const openEdit = (e: GameEvent) => {
    if (e.type === 'period_end' || e.type === 'lineup' || e.type === 'jump_ball') {
      const text = e.type === 'lineup' ? `En pista: ${who(e)}` : e.type === 'jump_ball' ? `Lo ganó ${who(e)}. ¿Borrarlo?` : '¿Borrar este fin de periodo?';
      Alert.alert(eventLabel(e), text, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Borrar', style: 'destructive', onPress: () => remove(e.id) },
      ]);
      return;
    }
    setDraftError(null);
    setDraft({
      id: e.id,
      team: e.team,
      type: e.type as StatEventType,
      made: e.made === 1,
      playerId: e.player_id,
      oppNumber: e.opp_number ?? '',
      period: e.period,
      clock: clockText(e.clock_ms),
    });
  };

  const openNew = () => {
    const last = events[events.length - 1];
    setDraftError(null);
    setDraft({
      id: null,
      team: 'us',
      type: typeOptions[0]?.value ?? 'fg2',
      made: true,
      playerId: null,
      oppNumber: '',
      period: last?.period ?? 1,
      clock: clockText(last?.clock_ms ?? match.period_minutes * 60_000),
    });
  };

  const remove = async (eventId: string) => {
    await deleteEvent(db, match.id, eventId);
    setDraft(null);
    load();
  };

  const saveDraft = async () => {
    if (!draft) return;
    const clockMs = parseClock(draft.clock);
    if (clockMs == null) return setDraftError('Reloj no válido (mm:ss).');
    if (draft.team === 'us' && !draft.playerId && draft.type !== 'timeout') return setDraftError('Elige el jugador.');
    const changes = {
      team: draft.team,
      type: draft.type,
      made: isShot(draft.type) ? (draft.made ? 1 : 0) : null,
      player_id: draft.team === 'us' ? draft.playerId : null,
      opp_number: draft.team === 'them' && draft.oppNumber.trim() ? draft.oppNumber.trim() : null,
      period: draft.period,
      clock_ms: clockMs,
    };
    if (draft.id) {
      const original = events.find((e) => e.id === draft.id);
      const moved = original && (original.period !== draft.period || original.clock_ms !== clockMs);
      // Si cambia el momento, se recoloca entre las jugadas de ese momento (afecta a +/- y quintetos)
      const seq = moved ? seqForInsert(events.filter((e) => e.id !== draft.id), draft.period, clockMs) : undefined;
      await updateEvent(db, match.id, draft.id, seq != null ? { ...changes, seq } : changes);
    } else {
      await addEvent(db, match.id, {
        team: changes.team,
        type: changes.type,
        made: changes.made == null ? null : changes.made === 1,
        playerId: changes.player_id,
        oppNumber: changes.opp_number,
        period: changes.period,
        clockMs,
        seq: seqForInsert(events, draft.period, clockMs),
      });
    }
    setDraft(null);
    load();
  };

  const maxPeriod = Math.max(match.current_period, ...events.map((e) => e.period), 1);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        <ChipGroup options={FILTERS} value={filter} onChange={(v) => setFilter(v ?? 'todas')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playerChips}>
          {squad.map((p) => (
            <Pressable
              key={p.player_id}
              onPress={() => setPlayerFilter((f) => (f === p.player_id ? null : p.player_id))}
              style={[styles.pchip, playerFilter === p.player_id && styles.pchipOn]}
            >
              <Text style={[styles.pchipText, playerFilter === p.player_id && { color: COLORS.primaryText }]}>{p.number}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        <View style={styles.inner}>
          <PrimaryButton label="＋ Añadir jugada olvidada" variant="secondary" onPress={openNew} />
          {visible.length === 0 && <Text style={styles.muted}>No hay jugadas con este filtro.</Text>}
          {visible.map(({ e, us, them }) => (
            <Pressable key={e.id} onPress={() => openEdit(e)} style={({ pressed }) => [styles.row, e.type === 'period_end' && styles.rowPeriod, pressed && { opacity: 0.7 }]}>
              <View style={styles.when}>
                <Text style={styles.period}>{periodLabel(e.period, match.periods)}</Text>
                <Text style={styles.clock}>{formatClock(e.clock_ms)}</Text>
              </View>
              <View style={[styles.sideBar, { backgroundColor: e.team === 'us' ? team.color : COLORS.danger }]} />
              <View style={styles.flex}>
                <Text style={[styles.label, eventPoints(e) > 0 && styles.bold]}>{eventLabel(e)}</Text>
                {who(e) !== '' && (
                  <Text style={styles.who} numberOfLines={2}>
                    {who(e)}
                  </Text>
                )}
              </View>
              <Text style={styles.score}>
                {us}-{them}
              </Text>
              <Ionicons name="create-outline" size={18} color={COLORS.textMuted} />
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* --- Editar / añadir --- */}
      <Modal visible={!!draft} animationType="slide" transparent onRequestClose={() => setDraft(null)}>
        <View style={styles.backdrop}>
          <ScrollView style={styles.sheet} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
            {draft && (
              <>
                <Text style={styles.sheetTitle}>{draft.id ? 'Corregir jugada' : 'Añadir jugada'}</Text>
                <Field label="Equipo">
                  <ChipGroup
                    options={[
                      { value: 'us', label: team.name },
                      { value: 'them', label: match.opponent },
                    ]}
                    value={draft.team}
                    onChange={(v) => v && set('team', v as Side)}
                  />
                </Field>
                <Field label="Jugada">
                  <ChipGroup options={typeOptions} value={draft.type} onChange={(v) => v && set('type', v)} />
                </Field>
                {isShot(draft.type) && (
                  <Field label="Resultado">
                    <ChipGroup
                      options={[
                        { value: 'si', label: 'Anotado' },
                        { value: 'no', label: 'Fallado' },
                      ]}
                      value={draft.made ? 'si' : 'no'}
                      onChange={(v) => set('made', v === 'si')}
                    />
                  </Field>
                )}
                {draft.team === 'us' ? (
                  <Field label="Jugador">
                    <ChipGroup
                      options={squad.map((p) => ({ value: p.player_id, label: `${p.number} ${playerShortName(p)}` }))}
                      value={draft.playerId}
                      onChange={(v) => set('playerId', v)}
                    />
                  </Field>
                ) : (
                  match.opponent_mode === 'jugadores' && (
                    <Field label="Dorsal del rival">
                      <TextField value={draft.oppNumber} onChangeText={(t) => set('oppNumber', t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" maxLength={2} />
                    </Field>
                  )
                )}
                <Field label="Periodo">
                  <ChipGroup
                    options={Array.from({ length: maxPeriod }, (_, i) => ({ value: String(i + 1), label: periodLabel(i + 1, match.periods) }))}
                    value={String(draft.period)}
                    onChange={(v) => v && set('period', Number(v))}
                  />
                </Field>
                <Field label="Reloj (tiempo que quedaba)" hint="mm:ss">
                  <TextField value={draft.clock} onChangeText={(t) => set('clock', maskTimeInput(t))} keyboardType="number-pad" maxLength={5} />
                </Field>
                {draftError && <Text style={styles.error}>{draftError}</Text>}
                <PrimaryButton label="Guardar" onPress={saveDraft} />
                {draft.id && <PrimaryButton label="Borrar jugada" variant="danger" onPress={() => remove(draft.id!)} />}
                <PrimaryButton label="Cancelar" variant="secondary" onPress={() => setDraft(null)} />
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = createStyles({
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  filters: {
    padding: SPACING.md,
    gap: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  playerChips: {
    gap: SPACING.xs,
  },
  pchip: {
    minWidth: 40,
    minHeight: 36,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.sm,
  },
  pchipOn: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pchipText: {
    color: COLORS.text,
    fontWeight: '800',
  },
  list: {
    padding: SPACING.md,
  },
  inner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    gap: SPACING.xs,
  },
  muted: {
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 52,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  rowPeriod: {
    backgroundColor: COLORS.surfacePressed,
  },
  when: {
    width: 52,
    alignItems: 'center',
  },
  period: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  clock: {
    color: COLORS.text,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  sideBar: {
    width: 4,
    alignSelf: 'stretch',
    marginVertical: 8,
    borderRadius: 2,
  },
  flex: {
    flex: 1,
  },
  label: {
    color: COLORS.text,
    fontSize: 14,
  },
  bold: {
    fontWeight: '800',
  },
  who: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  score: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
  },
  sheetContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xl,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  sheetTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  error: {
    color: COLORS.danger,
    fontWeight: '600',
  },
});
