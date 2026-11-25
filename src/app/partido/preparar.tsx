import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import EmptyState from '@/components/EmptyState';
import Notice from '@/components/Notice';
import PlayerAvatar from '@/components/PlayerAvatar';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { Row, Section } from '@/components/SettingsList';
import SmallButton from '@/components/SmallButton';
import { ChipGroup, Field, TextField } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import {
  createMatch,
  deleteMatch,
  getMatch,
  getMatchPlayers,
  matchStats,
  MATCH_TYPES,
  OPPONENT_MODES,
  STATS_TEMPLATES,
  updateMatch,
  type MatchInput,
  type MatchType,
  type OpponentMode,
  type StatsTemplate,
} from '@/db/matches';
import { listRoster, positionLabel, type RosterPlayer } from '@/db/players';
import {
  formatDisplayDate,
  isValidTime,
  maskDateInput,
  maskTimeInput,
  parseDisplayDate,
  toIsoDate,
} from '@/lib/dates';
import {
  DEFAULT_FORMAT,
  MAX_SQUAD,
  parseFormatNumber,
  STARTERS,
  validateLineup,
} from '@/lib/matchRules';
import { getSetting, setSetting } from '@/db/teams';
import { startMatch } from '@/db/events';
import { resolveStats, TEMPLATE_KEYS, type StatKey } from '@/lib/stats/catalog';
import StatsPicker, { LostMetricsNotice } from '@/components/StatsPicker';
import { playerShortName } from '@/lib/text';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

const STEPS = ['Datos', 'Convocatoria', 'Quinteto', 'Opciones'] as const;

const SIDES = [
  { value: 'local', label: 'Local' },
  { value: 'visitante', label: 'Visitante' },
] as const;

type Form = {
  opponent: string;
  date: string; // dd/mm/aaaa
  time: string; // hh:mm
  side: 'local' | 'visitante';
  matchType: MatchType;
  venue: string;
  squad: string[]; // ids convocados (en orden de dorsal)
  starters: string[];
  opponentMode: OpponentMode;
  statsTemplate: StatsTemplate;
  /** Selección "a la carta" */
  customStats: StatKey[];
  periods: string;
  periodMinutes: string;
  overtimeMinutes: string;
};

const initialForm = (roster: RosterPlayer[], customStats: StatKey[]): Form => ({
  opponent: '',
  date: formatDisplayDate(toIsoDate()),
  time: '',
  side: 'local',
  matchType: 'liga',
  venue: '',
  // Si caben todos en la convocatoria, se marcan todos (lo más habitual)
  squad: roster.length <= MAX_SQUAD ? roster.map((p) => p.id) : [],
  starters: [],
  opponentMode: 'equipo',
  statsTemplate: 'completo',
  customStats,
  periods: String(DEFAULT_FORMAT.periods),
  periodMinutes: String(DEFAULT_FORMAT.periodMinutes),
  overtimeMinutes: String(DEFAULT_FORMAT.overtimeMinutes),
});

/**
 * Pantalla 5 — Nuevo partido / preparación, en 4 pasos:
 *  1. Datos (rival, fecha, hora, local/visitante, tipo, pabellón)
 *  2. Convocatoria
 *  3. Quinteto inicial
 *  4. Opciones (registro del rival, estadísticas, formato, vídeo)
 * Se puede "Guardar para más tarde" (queda pendiente en la lista) o "Empezar partido".
 * Con `?id=` edita un partido pendiente.
 */
export default function PrepararPartido() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { team, season } = useCurrentTeam();
  const [roster, setRoster] = useState<RosterPlayer[] | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState<'later' | 'start' | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);

  // Cargar plantilla (y el partido si se está editando)
  useEffect(() => {
    if (!season) return;
    (async () => {
      const r = await listRoster(db, season.id);
      setRoster(r);
      if (!id) {
        // "A la carta" recuerda la última selección
        const saved = await getSetting(db, 'custom_stats');
        setForm(initialForm(r, saved ? (JSON.parse(saved) as StatKey[]) : TEMPLATE_KEYS.completo));
        return;
      }
      const [m, players] = await Promise.all([getMatch(db, id), getMatchPlayers(db, id)]);
      if (!m) {
        router.back();
        return;
      }
      setForm({
        opponent: m.opponent,
        date: formatDisplayDate(m.date),
        time: m.time ?? '',
        side: m.is_home ? 'local' : 'visitante',
        matchType: m.match_type,
        venue: m.venue ?? '',
        squad: r.filter((p) => players.some((mp) => mp.player_id === p.id)).map((p) => p.id),
        starters: players.filter((mp) => mp.is_starter).map((mp) => mp.player_id),
        opponentMode: m.opponent_mode,
        statsTemplate: m.stats_template,
        customStats: matchStats(m),
        periods: String(m.periods),
        periodMinutes: String(m.period_minutes),
        overtimeMinutes: String(m.overtime_minutes),
      });
    })();
  }, [db, id, season]);

  // Al volver de "Añadir jugador" (paso 2), recargar la plantilla sin perder lo ya rellenado
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      if (season) listRoster(db, season.id).then(setRoster);
    }, [db, season]),
  );

  const byId = useMemo(() => new Map((roster ?? []).map((p) => [p.id, p])), [roster]);

  if (!team || !season || !roster || !form) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => (f ? { ...f, [key]: value } : f));

  // --- Validación por paso -------------------------------------------------
  const stepErrors = (s: number): string[] => {
    const e: string[] = [];
    if (s === 0) {
      if (!form.opponent.trim()) e.push('Escribe el nombre del rival.');
      if (!parseDisplayDate(form.date)) e.push('Fecha no válida (dd/mm/aaaa).');
      if (form.time.trim() && !isValidTime(form.time)) e.push('Hora no válida (hh:mm).');
    }
    if (s === 1 || s === 2) {
      const check = validateLineup(form.squad, form.starters);
      if (s === 1) e.push(...check.errors.filter((x) => x.startsWith('Convoca')));
      else e.push(...check.errors);
    }
    if (s === 3) {
      if (parseFormatNumber(form.periods, 1, 8) == null) e.push('Número de periodos: de 1 a 8.');
      if (parseFormatNumber(form.periodMinutes, 1, 20) == null) e.push('Minutos por periodo: de 1 a 20.');
      if (parseFormatNumber(form.overtimeMinutes, 1, 10) == null) e.push('Minutos de prórroga: de 1 a 10.');
    }
    return e;
  };

  const goTo = (s: number) => {
    setErrors([]);
    setStep(s);
  };

  const next = () => {
    const e = stepErrors(step);
    setErrors(e);
    if (e.length === 0) setStep(step + 1);
  };

  /** Valida todo; si hay errores, lleva al primer paso con problemas */
  const validateAll = (): boolean => {
    for (let s = 0; s < STEPS.length; s++) {
      const e = stepErrors(s);
      if (e.length > 0) {
        setStep(s);
        setErrors(e);
        return false;
      }
    }
    return true;
  };

  const buildInput = (): MatchInput => ({
    opponent: form.opponent,
    date: parseDisplayDate(form.date)!,
    time: form.time.trim() || null,
    isHome: form.side === 'local',
    matchType: form.matchType,
    venue: form.venue,
    opponentMode: form.opponentMode,
    statsTemplate: form.statsTemplate,
    statsConfig: resolveStats(form.statsTemplate, form.customStats),
    periods: Number(form.periods),
    periodMinutes: Number(form.periodMinutes),
    overtimeMinutes: Number(form.overtimeMinutes),
    players: form.squad.map((pid) => ({
      playerId: pid,
      number: byId.get(pid)?.number ?? '',
      isStarter: form.starters.includes(pid),
    })),
  });

  const save = async (mode: 'later' | 'start') => {
    if (saving) return;
    // "Guardar para más tarde" solo exige los datos básicos; "Empezar" exige todo
    if (mode === 'later') {
      const e = stepErrors(0);
      if (e.length > 0) {
        setStep(0);
        setErrors(e);
        return;
      }
    } else if (!validateAll()) {
      return;
    }
    setSaving(mode);
    try {
      const input = buildInput();
      const matchId = id ?? (await createMatch(db, team.id, season.id, input));
      if (id) await updateMatch(db, id, input);
      if (form.statsTemplate === 'personalizado') {
        await setSetting(db, 'custom_stats', JSON.stringify(form.customStats));
      }
      if (mode === 'later') {
        router.back();
      } else {
        await startMatch(db, matchId);
        router.replace({ pathname: '/partido/directo/[id]', params: { id: matchId } });
      }
    } catch (err) {
      console.error('[PrepararPartido] Error al guardar', err);
      setErrors(['No se ha podido guardar el partido. Inténtalo de nuevo.']);
      setSaving(null);
    }
  };

  const confirmDelete = () =>
    Alert.alert('Borrar partido', `¿Borrar el partido contra ${form.opponent}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          if (id) await deleteMatch(db, id);
          router.back();
        },
      },
    ]);

  // --- Convocatoria y quinteto -------------------------------------------
  const toggleSquad = (pid: string) => {
    const inSquad = form.squad.includes(pid);
    setForm({
      ...form,
      squad: inSquad ? form.squad.filter((x) => x !== pid) : roster.filter((p) => p.id === pid || form.squad.includes(p.id)).map((p) => p.id),
      // Si se quita de la convocatoria, deja de ser titular
      starters: inSquad ? form.starters.filter((x) => x !== pid) : form.starters,
    });
  };

  const toggleStarter = (pid: string) => {
    if (form.starters.includes(pid)) set('starters', form.starters.filter((x) => x !== pid));
    else if (form.starters.length < STARTERS) set('starters', [...form.starters, pid]);
  };

  const lineupWarnings = validateLineup(form.squad, form.starters).warnings;
  const isLast = step === STEPS.length - 1;

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Editar partido' : 'Nuevo partido' }} />
      <Screen
        footer={
          <>
            {errors.length > 0 && (
              <View style={styles.errors}>
                {errors.map((e) => (
                  <Text key={e} style={styles.errorText}>
                    • {e}
                  </Text>
                ))}
              </View>
            )}
            {isLast ? (
              <>
                <PrimaryButton label="▶  Empezar partido" onPress={() => save('start')} loading={saving === 'start'} />
                <PrimaryButton
                  label="Guardar para más tarde"
                  variant="secondary"
                  onPress={() => save('later')}
                  loading={saving === 'later'}
                />
              </>
            ) : (
              <View style={styles.navRow}>
                {step > 0 && (
                  <View style={styles.flex}>
                    <PrimaryButton label="Atrás" variant="secondary" onPress={() => goTo(step - 1)} />
                  </View>
                )}
                <View style={styles.flex}>
                  <PrimaryButton label="Siguiente" onPress={next} />
                </View>
              </View>
            )}
          </>
        }
      >
        {/* --- Indicador de pasos (se puede saltar a cualquiera) --- */}
        <View style={styles.steps}>
          {STEPS.map((label, i) => (
            <Pressable
              key={label}
              onPress={() => goTo(i)}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === step }}
              style={[styles.step, i === step && styles.stepActive]}
            >
              <Text style={[styles.stepNumber, i === step && styles.stepTextActive]}>{i + 1}</Text>
              <Text style={[styles.stepLabel, i === step && styles.stepTextActive]} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* --- Paso 1: Datos --- */}
        {step === 0 && (
          <>
            <Field label="Rival" required>
              <TextField
                value={form.opponent}
                onChangeText={(t) => set('opponent', t)}
                placeholder="Ej.: CB Torrejón"
                autoCapitalize="words"
                maxLength={60}
              />
            </Field>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Field label="Fecha" required>
                  <TextField
                    value={form.date}
                    onChangeText={(t) => set('date', maskDateInput(t))}
                    placeholder="dd/mm/aaaa"
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                </Field>
              </View>
              <View style={styles.timeCol}>
                <Field label="Hora">
                  <TextField
                    value={form.time}
                    onChangeText={(t) => set('time', maskTimeInput(t))}
                    placeholder="18:30"
                    keyboardType="number-pad"
                    maxLength={5}
                  />
                </Field>
              </View>
            </View>
            <Field label="Jugamos de">
              <ChipGroup options={SIDES} value={form.side} onChange={(v) => v && set('side', v)} />
            </Field>
            <Field label="Tipo de partido">
              <ChipGroup options={MATCH_TYPES} value={form.matchType} onChange={(v) => v && set('matchType', v)} />
            </Field>
            <Field label="Pabellón">
              <TextField
                value={form.venue}
                onChangeText={(t) => set('venue', t)}
                placeholder="Opcional"
                autoCapitalize="words"
                maxLength={80}
              />
            </Field>
          </>
        )}

        {/* --- Paso 2: Convocatoria --- */}
        {step === 1 &&
          (roster.length === 0 ? (
            <EmptyState
              icon="people-outline"
              title="No hay jugadores en la plantilla"
              text="Para convocar, primero añade a tus jugadores."
              actionLabel="Añadir jugadores"
              onAction={() => router.push('/jugador/nuevo')}
            />
          ) : (
            <>
              <View style={styles.countRow}>
                <Text style={styles.count}>
                  {form.squad.length} convocados <Text style={styles.countMuted}>de {roster.length}</Text>
                </Text>
                <SmallButton label="Todos" onPress={() => setForm({ ...form, squad: roster.map((p) => p.id) })} />
                <SmallButton label="Ninguno" onPress={() => setForm({ ...form, squad: [], starters: [] })} />
              </View>
              {lineupWarnings.map((w) => (
                <Notice key={w} variant="warning">
                  {w}
                </Notice>
              ))}
              <View style={styles.list}>
                {roster.map((p) => (
                  <SelectRow
                    key={p.id}
                    player={p}
                    color={team.color}
                    selected={form.squad.includes(p.id)}
                    onPress={() => toggleSquad(p.id)}
                  />
                ))}
              </View>
              <SmallButton label="＋ Añadir jugador a la plantilla" onPress={() => router.push('/jugador/nuevo')} />
            </>
          ))}

        {/* --- Paso 3: Quinteto inicial --- */}
        {step === 2 && (
          <>
            <Text style={styles.count}>
              Quinteto inicial: {form.starters.length}/{STARTERS}
            </Text>
            {form.squad.length === 0 ? (
              <Notice variant="warning">Primero elige la convocatoria (paso 2).</Notice>
            ) : (
              <View style={styles.list}>
                {form.squad.map((pid) => {
                  const p = byId.get(pid);
                  if (!p) return null;
                  const selected = form.starters.includes(pid);
                  return (
                    <SelectRow
                      key={pid}
                      player={p}
                      color={team.color}
                      selected={selected}
                      disabled={!selected && form.starters.length >= STARTERS}
                      star
                      onPress={() => toggleStarter(pid)}
                    />
                  );
                })}
              </View>
            )}
          </>
        )}

        {/* --- Paso 4: Opciones --- */}
        {step === 3 && (
          <>
            <Field label="¿Cómo registras al rival?">
              <View style={styles.options}>
                {OPPONENT_MODES.map((o) => (
                  <OptionCard
                    key={o.value}
                    title={o.label}
                    description={o.description}
                    selected={form.opponentMode === o.value}
                    onPress={() => set('opponentMode', o.value)}
                  />
                ))}
              </View>
            </Field>

            <Field label="Estadísticas a registrar">
              <View style={styles.options}>
                {STATS_TEMPLATES.map((o) => (
                  <OptionCard
                    key={o.value}
                    title={o.label}
                    description={o.description}
                    selected={form.statsTemplate === o.value}
                    onPress={() => set('statsTemplate', o.value)}
                  />
                ))}
              </View>
              {form.statsTemplate === 'personalizado' && (
                <SmallButton label={`Elegir estadísticas… (${resolveStats('personalizado', form.customStats).length})`} onPress={() => setPickerVisible(true)} />
              )}
              <LostMetricsNotice
                enabled={resolveStats(form.statsTemplate, form.customStats)}
                opponentMode={form.opponentMode}
              />
            </Field>

            <Field label="Formato del partido" hint="Por defecto: 4 cuartos de 10 min y prórrogas de 5 min.">
              <View style={styles.row}>
                <FormatInput label="Periodos" value={form.periods} onChange={(t) => set('periods', t)} />
                <FormatInput label="Min/periodo" value={form.periodMinutes} onChange={(t) => set('periodMinutes', t)} />
                <FormatInput label="Min prórroga" value={form.overtimeMinutes} onChange={(t) => set('overtimeMinutes', t)} />
              </View>
              <SmallButton
                label="Restablecer 4 × 10"
                onPress={() =>
                  setForm({
                    ...form,
                    periods: String(DEFAULT_FORMAT.periods),
                    periodMinutes: String(DEFAULT_FORMAT.periodMinutes),
                    overtimeMinutes: String(DEFAULT_FORMAT.overtimeMinutes),
                  })
                }
              />
            </Field>

            <Section title="Vídeo">
              <Row
                icon="videocam-outline"
                label="Vídeo del partido"
                description="Se enlaza al terminar, desde el resumen del partido (YouTube, Drive o un vídeo del móvil)"
              />
            </Section>

            {id && (
              <View style={styles.dangerZone}>
                <SmallButton label="Borrar partido" icon="trash-outline" variant="danger" onPress={confirmDelete} />
              </View>
            )}
          </>
        )}
      </Screen>
      <StatsPicker
        visible={pickerVisible}
        value={form.customStats}
        opponentMode={form.opponentMode}
        onChange={(keys) => set('customStats', keys)}
        onClose={() => setPickerVisible(false)}
      />
    </>
  );
}

// --- Piezas de la pantalla ---------------------------------------------------

type SelectRowProps = {
  player: RosterPlayer;
  color: string;
  selected: boolean;
  disabled?: boolean;
  /** Icono de estrella (titular) en lugar de casilla */
  star?: boolean;
  onPress: () => void;
};

function SelectRow({ player, color, selected, disabled, star, onPress }: SelectRowProps) {
  const icon = star ? (selected ? 'star' : 'star-outline') : selected ? 'checkbox' : 'square-outline';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      style={({ pressed }) => [
        styles.selectRow,
        pressed && { backgroundColor: COLORS.surfacePressed },
        disabled && { opacity: 0.4 },
      ]}
    >
      <PlayerAvatar size={40} photoUri={player.photo_path} number={player.number} color={color} />
      <Text style={styles.selectNumber}>{player.number}</Text>
      <View style={styles.flex}>
        <Text style={styles.selectName}>{playerShortName(player)}</Text>
        {player.position && <Text style={styles.selectMeta}>{positionLabel(player.position)}</Text>}
      </View>
      <Ionicons name={icon} size={26} color={selected ? COLORS.primary : COLORS.textMuted} />
    </Pressable>
  );
}

function OptionCard({
  title,
  description,
  selected,
  onPress,
}: {
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={22}
        color={selected ? COLORS.primary : COLORS.textMuted}
      />
      <View style={styles.flex}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionText}>{description}</Text>
      </View>
    </Pressable>
  );
}

function FormatInput({ label, value, onChange }: { label: string; value: string; onChange: (t: string) => void }) {
  return (
    <View style={styles.flex}>
      <Text style={styles.formatLabel}>{label}</Text>
      <TextField
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 2))}
        keyboardType="number-pad"
        maxLength={2}
        style={styles.formatInput}
      />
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
  flex: {
    flex: 1,
  },
  steps: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  step: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  stepActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  stepNumber: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  stepLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  stepTextActive: {
    color: COLORS.primaryText,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  navRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  timeCol: {
    width: 110,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  count: {
    flex: 1,
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  countMuted: {
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  list: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 60,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  selectNumber: {
    width: 28,
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  selectName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  selectMeta: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  options: {
    gap: SPACING.sm,
  },
  option: {
    flexDirection: 'row',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  optionSelected: {
    borderColor: COLORS.primary,
  },
  optionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  optionText: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  formatLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  formatInput: {
    textAlign: 'center',
  },
  errors: {
    gap: 2,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  dangerZone: {
    marginTop: SPACING.lg,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: 'flex-start',
  },
});
