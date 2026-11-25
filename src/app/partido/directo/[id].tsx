import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useKeepAwake } from 'expo-keep-awake';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActionSheet,
  OpponentNumberPicker,
  ShotMapModal,
  SubstitutionModal,
  type MenuItem,
} from '@/components/live/LiveModals';
import { useCurrentTeam } from '@/context/CurrentTeam';
import {
  addEvent,
  clockOf,
  deleteEvent,
  endPeriod,
  finishMatch,
  listEvents,
  saveClock,
  startNextPeriod,
  type NewEvent,
} from '@/db/events';
import { getMatch, getMatchSquad, matchStats, type Match, type SquadPlayer } from '@/db/matches';
import { contextOf } from '@/db/stats';
import { EVENT_STAT, eventLabel, formatClock, isFieldGoal, periodLabel, periodName, type GameEvent, type Side, type StatEventType } from '@/lib/stats/events';
import {
  adjustClock,
  afterPeriod,
  currentRemaining,
  deriveLiveState,
  FOUL_OUT,
  inBonus,
  startClock,
  stopClock,
  type ClockState,
} from '@/lib/stats/live';
import { playerShortName } from '@/lib/text';
import { readableTextColor } from '@/lib/colors';
import { COLORS, RADIUS, SPACING } from '@/theme';

type ActionDef = { type: StatEventType; made?: boolean; label: string; tone?: 'made' | 'miss' };

/** Botonera completa; se muestran solo las estadísticas activas en el partido */
const ACTIONS: ActionDef[] = [
  { type: 'fg2', made: true, label: '2 ✓', tone: 'made' },
  { type: 'fg3', made: true, label: '3 ✓', tone: 'made' },
  { type: 'ft', made: true, label: 'TL ✓', tone: 'made' },
  { type: 'fg2', made: false, label: '2 ✗', tone: 'miss' },
  { type: 'fg3', made: false, label: '3 ✗', tone: 'miss' },
  { type: 'ft', made: false, label: 'TL ✗', tone: 'miss' },
  { type: 'reb_of', label: 'Reb. of.' },
  { type: 'reb_def', label: 'Reb. def.' },
  { type: 'ast', label: 'Asist.' },
  { type: 'tov', label: 'Pérdida' },
  { type: 'stl', label: 'Robo' },
  { type: 'blk', label: 'Tapón' },
  { type: 'foul', label: 'Falta' },
  { type: 'foul_drawn', label: 'F. recib.' },
];

type Actor = { side: 'us'; playerId: string } | { side: 'them' };
type Pending = { action: ActionDef; side: Side; playerId: string | null; oppNumber: string | null };
type Prompt = { kind: 'ast'; scorer: string | null } | { kind: 'reb'; shooterSide: Side } | null;

/**
 * Funcionalidad 2 — Partido en directo. Pensada para ir rapidísimo desde el banquillo:
 * 1) toca un jugador (o RIVAL)  2) toca la acción. Tras una canasta propone la asistencia y tras
 * un fallo, el rebote, a un toque. Todo se guarda al momento (jugada a jugada, con hora real),
 * así que si se cierra la app el partido sigue donde estaba.
 */
export default function PartidoDirecto() {
  useKeepAwake(); // pantalla siempre encendida durante el partido
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team } = useCurrentTeam();
  const { width } = useWindowDimensions();

  const [match, setMatch] = useState<Match | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [clock, setClock] = useState<ClockState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [actor, setActor] = useState<Actor | null>(null);
  const [prompt, setPrompt] = useState<Prompt>(null);
  const [numberFor, setNumberFor] = useState<Pending | null>(null);
  const [shotFor, setShotFor] = useState<Pending | null>(null);
  const [subsOpen, setSubsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [clockMenuOpen, setClockMenuOpen] = useState(false);
  const buzzerFired = useRef(false);

  const load = useCallback(async () => {
    if (!id) return;
    const [m, evs, sq] = await Promise.all([getMatch(db, id), listEvents(db, id), getMatchSquad(db, id)]);
    if (!m) {
      router.back();
      return;
    }
    if (m.status === 'finalizado') {
      router.replace({ pathname: '/partido/[id]', params: { id: m.id } });
      return;
    }
    setMatch(m);
    setEvents(evs);
    setSquad(sq);
    setClock(clockOf(m));
  }, [db, id]);

  // Recargar al volver (p. ej. tras corregir jugadas en el repaso)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Tic del reloj (solo cuando está en marcha)
  useEffect(() => {
    if (!clock?.startedAt) return;
    buzzerFired.current = false;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [clock?.startedAt]);

  const enabled = useMemo(() => (match ? matchStats(match) : []), [match]);
  const live = useMemo(
    () => (match && clock ? deriveLiveState(events, clock.period, match.periods) : null),
    [events, match, clock],
  );
  const remaining = clock ? currentRemaining(clock, now) : 0;

  const updateClock = useCallback(
    async (c: ClockState) => {
      setClock(c);
      setNow(Date.now());
      if (match) await saveClock(db, match.id, c);
    },
    [db, match],
  );

  // Bocina: al llegar a 0 se para el reloj y se cierra el periodo
  useEffect(() => {
    if (!match || !clock?.startedAt || remaining > 0 || buzzerFired.current) return;
    buzzerFired.current = true;
    (async () => {
      const stopped = { ...stopClock(clock), remainingMs: 0 };
      await updateClock(stopped);
      await endPeriod(db, match.id, clock.period, 0);
      setEvents(await listEvents(db, match.id));
    })();
  }, [remaining, clock, match, db, updateClock]);

  if (!match || !clock || !live || !team) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const has = (k: (typeof enabled)[number]) => enabled.includes(k);
  const subsOn = has('subs');
  const ctx = contextOf(match);
  const names: Record<string, string> = Object.fromEntries(squad.map((p) => [p.player_id, playerShortName(p)]));
  const numberOf = (pid: string) => squad.find((p) => p.player_id === pid)?.number ?? '?';
  // Con cambios: los 5 en pista. Sin cambios: toda la convocatoria.
  const courtIds = subsOn ? (live.onCourt.length > 0 ? live.onCourt : squad.filter((p) => p.is_starter).map((p) => p.player_id)) : squad.map((p) => p.player_id);
  const actions = ACTIONS.filter((a) => has(EVENT_STAT[a.type]));
  const oppMode = match.opponent_mode;
  const running = !!clock.startedAt;

  // --- Registrar ---------------------------------------------------------------
  const record = async (e: Omit<NewEvent, 'period' | 'clockMs'>) => {
    const ev = await addEvent(db, match.id, { ...e, period: clock.period, clockMs: currentRemaining(clock) });
    setEvents((prev) => [...prev, ev]);
    return ev;
  };

  const commit = async (p: Pending, pos: { x: number; y: number } | null) => {
    const { action, side, playerId, oppNumber } = p;
    await record({ team: side, type: action.type, made: action.made ?? null, playerId, oppNumber, x: pos?.x, y: pos?.y });
    setActor(null);
    // Propuestas rápidas a un toque
    if (isFieldGoal(action.type) && action.made && side === 'us' && has('ast')) setPrompt({ kind: 'ast', scorer: playerId });
    else if (isFieldGoal(action.type) && action.made === false && (has('reb_of') || has('reb_def'))) setPrompt({ kind: 'reb', shooterSide: side });
    else setPrompt(null);
  };

  const proceed = (p: Pending) => {
    if (has('shot_map') && isFieldGoal(p.action.type)) setShotFor(p);
    else commit(p, null);
  };

  const onAction = (a: ActionDef) => {
    if (!actor) return;
    if (actor.side === 'them') {
      const pending: Pending = { action: a, side: 'them', playerId: null, oppNumber: null };
      if (oppMode === 'jugadores') setNumberFor(pending);
      else proceed(pending);
    } else {
      proceed({ action: a, side: 'us', playerId: actor.playerId, oppNumber: null });
    }
  };

  const selectActor = (a: Actor) => {
    setPrompt(null);
    setActor((cur) => (cur && cur.side === a.side && (a.side === 'them' || (cur.side === 'us' && cur.playerId === a.playerId)) ? null : a));
  };

  const quickOppPoints = (type: 'fg2' | 'fg3' | 'ft') => {
    setPrompt(null);
    record({ team: 'them', type, made: true });
  };

  const undo = async () => {
    const last = [...events].reverse().find((e) => e.type !== 'period_start' && e.type !== 'period_end');
    if (!last) return;
    await deleteEvent(db, match.id, last.id);
    setEvents((prev) => prev.filter((e) => e.id !== last.id));
    setPrompt(null);
  };

  // --- Reloj y periodos --------------------------------------------------------
  const toggleClock = () => {
    if (live.periodEnded) return;
    updateClock(running ? stopClock(clock) : startClock(clock));
  };

  const endPeriodNow = async () => {
    const stopped = stopClock(clock);
    await updateClock(stopped);
    await endPeriod(db, match.id, clock.period, stopped.remainingMs);
    setEvents(await listEvents(db, match.id));
  };

  const reopenPeriod = async () => {
    const endEv = [...events].reverse().find((e) => e.type === 'period_end' && e.period === clock.period);
    if (endEv) {
      await deleteEvent(db, match.id, endEv.id);
      setEvents((prev) => prev.filter((e) => e.id !== endEv.id));
    }
  };

  const nextPeriod = async () => {
    await startNextPeriod(db, { ...match, current_period: clock.period });
    await load();
  };

  const finish = async () => {
    if (running) await updateClock(stopClock(clock));
    if (!live.periodEnded) await endPeriod(db, match.id, clock.period, stopClock(clock).remainingMs);
    await finishMatch(db, match.id);
    router.replace({ pathname: '/partido/[id]', params: { id: match.id } });
  };

  const confirmFinish = () =>
    Alert.alert('Finalizar partido', `¿Terminar el partido con ${live.score.us}-${live.score.them}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Finalizar', style: 'destructive', onPress: finish },
    ]);

  const timeout = (side: Side) => record({ team: side, type: 'timeout' });

  const menuItems: MenuItem[] = [
    ...(has('timeouts')
      ? [
          { label: `⏱  Tiempo muerto ${team.name}`, onPress: () => timeout('us') },
          { label: `⏱  Tiempo muerto ${match.opponent}`, onPress: () => timeout('them') },
        ]
      : []),
    { label: '🕒  Ajustar reloj', onPress: () => setClockMenuOpen(true) },
    ...(live.periodEnded ? [] : [{ label: `⏹  Terminar ${periodName(clock.period, match.periods).toLowerCase()} ahora`, onPress: endPeriodNow }]),
    { label: '📋  Jugada a jugada', onPress: () => router.push({ pathname: '/partido/jugadas/[id]', params: { id: match.id } }) },
    { label: '🏁  Finalizar partido', onPress: confirmFinish, danger: true },
    { label: '↩️  Salir (el partido queda guardado)', onPress: () => router.back() },
  ];

  const clockItems: MenuItem[] = [
    { label: '+ 10 segundos', onPress: () => updateClock(adjustClock(clock, 10_000, ctx)) },
    { label: '+ 1 segundo', onPress: () => updateClock(adjustClock(clock, 1_000, ctx)) },
    { label: '− 1 segundo', onPress: () => updateClock(adjustClock(clock, -1_000, ctx)) },
    { label: '− 10 segundos', onPress: () => updateClock(adjustClock(clock, -10_000, ctx)) },
    { label: '− 1 minuto', onPress: () => updateClock(adjustClock(clock, -60_000, ctx)) },
  ];

  // --- Pieza: botón de jugador ---------------------------------------------------
  const playerButtonWidth = width >= 700 ? '18.5%' : courtIds.length > 5 ? '31.5%' : '18.5%';
  const lastEvent = [...events].reverse().find((e) => e.type !== 'period_start' && e.type !== 'period_end');
  const describe = (e: GameEvent) => {
    const who = e.team === 'us' ? (e.player_id ? names[e.player_id] ?? '' : team.name) : `${match.opponent}${e.opp_number ? ` #${e.opp_number}` : ''}`;
    return e.type === 'lineup' ? 'Cambio' : `${eventLabel(e)} · ${who}`;
  };
  const after = afterPeriod(clock.period, match.periods, live.score);
  const teamColor = team.color;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* --- Marcador --- */}
      <View style={styles.scoreboard}>
        <Pressable onPress={() => setMenuOpen(true)} hitSlop={10} accessibilityLabel="Menú del partido" style={styles.menuButton}>
          <Ionicons name="menu" size={26} color={COLORS.text} />
        </Pressable>
        <View style={styles.side}>
          <Text style={styles.teamName} numberOfLines={1}>
            {team.name}
          </Text>
          <Text style={styles.score}>{live.score.us}</Text>
          <Text style={[styles.fouls, inBonus(live.teamFouls.us) && styles.bonus]}>
            F {live.teamFouls.us}
            {has('timeouts') ? ` · TM ${live.timeouts.us}` : ''}
          </Text>
        </View>
        <Pressable onPress={toggleClock} onLongPress={() => setClockMenuOpen(true)} style={styles.clockBox} accessibilityLabel={running ? 'Parar reloj' : 'Arrancar reloj'}>
          <Text style={styles.period}>{periodLabel(clock.period, match.periods)}</Text>
          <Text style={[styles.clock, running && { color: COLORS.primary }]}>{formatClock(remaining)}</Text>
          <Ionicons name={running ? 'pause' : 'play'} size={22} color={live.periodEnded ? COLORS.border : COLORS.text} />
        </Pressable>
        <View style={styles.side}>
          <Text style={styles.teamName} numberOfLines={1}>
            {match.opponent}
          </Text>
          <Text style={styles.score}>{live.score.them}</Text>
          <Text style={[styles.fouls, inBonus(live.teamFouls.them) && styles.bonus]}>
            F {live.teamFouls.them}
            {has('timeouts') ? ` · TM ${live.timeouts.them}` : ''}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {/* --- Fin de periodo --- */}
        {live.periodEnded && (
          <View style={styles.periodPanel}>
            <Text style={styles.periodTitle}>Fin del {periodName(clock.period, match.periods).toLowerCase()}</Text>
            {after === 'next_period' && <BigButton label={`Empezar ${periodName(clock.period + 1, match.periods).toLowerCase()}`} onPress={nextPeriod} />}
            {after === 'overtime' && (
              <>
                <BigButton label="Jugar prórroga" onPress={nextPeriod} />
                <SmallLink label="Terminar con empate" onPress={confirmFinish} />
              </>
            )}
            {after === 'finish' && <BigButton label="🏁 Finalizar partido" onPress={confirmFinish} />}
            <SmallLink label="Seguir en este periodo (deshacer el final)" onPress={reopenPeriod} />
          </View>
        )}

        {/* --- Propuesta rápida (asistencia / rebote) --- */}
        {prompt && (
          <View style={styles.prompt}>
            <Text style={styles.promptTitle}>{prompt.kind === 'ast' ? '¿Asistencia de…?' : '¿Rebote?'}</Text>
            <View style={styles.promptRow}>
              {prompt.kind === 'ast' &&
                courtIds
                  .filter((pid) => pid !== prompt.scorer)
                  .map((pid) => (
                    <Chip
                      key={pid}
                      label={numberOf(pid)}
                      a11y={`Asistencia de ${numberOf(pid)}`}
                      onPress={() => {
                        setPrompt(null);
                        record({ team: 'us', type: 'ast', playerId: pid });
                      }}
                    />
                  ))}
              {prompt.kind === 'reb' && (
                <>
                  {has(prompt.shooterSide === 'us' ? 'reb_of' : 'reb_def') &&
                    courtIds.map((pid) => (
                      <Chip
                        key={pid}
                        label={numberOf(pid)}
                        a11y={`Rebote de ${numberOf(pid)}`}
                        onPress={() => {
                          setPrompt(null);
                          record({ team: 'us', type: prompt.shooterSide === 'us' ? 'reb_of' : 'reb_def', playerId: pid });
                        }}
                      />
                    ))}
                  {oppMode !== 'marcador' && has(prompt.shooterSide === 'us' ? 'reb_def' : 'reb_of') && (
                    <Chip
                      label="Rival"
                      a11y="Rebote del rival"
                      wide
                      onPress={() => {
                        setPrompt(null);
                        record({ team: 'them', type: prompt.shooterSide === 'us' ? 'reb_def' : 'reb_of' });
                      }}
                    />
                  )}
                </>
              )}
              <Chip label="✕" a11y="Cerrar sugerencia" onPress={() => setPrompt(null)} />
            </View>
          </View>
        )}

        {/* --- Jugadores --- */}
        <View style={styles.players}>
          {courtIds.map((pid) => {
            const selected = actor?.side === 'us' && actor.playerId === pid;
            const fouls = live.playerFouls[pid] ?? 0;
            return (
              <Pressable
                key={pid}
                onPress={() => selectActor({ side: 'us', playerId: pid })}
                accessibilityRole="button"
                accessibilityLabel={`Jugador ${numberOf(pid)} ${names[pid] ?? ''}`}
                style={[
                  styles.player,
                  { width: playerButtonWidth },
                  selected && { backgroundColor: teamColor, borderColor: teamColor },
                  fouls >= FOUL_OUT && styles.playerOut,
                ]}
              >
                <Text style={[styles.playerNumber, selected && { color: readableTextColor(teamColor) }]}>{numberOf(pid)}</Text>
                <Text style={[styles.playerName, selected && { color: readableTextColor(teamColor) }]} numberOfLines={1}>
                  {names[pid] ?? ''}
                </Text>
                <Text style={[styles.playerMeta, selected && { color: readableTextColor(teamColor) }]}>
                  {live.playerPoints[pid] ?? 0}p{has('foul') ? ` · ${fouls >= FOUL_OUT ? 'ELIM' : `${fouls}F`}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* --- Rival --- */}
        {oppMode === 'marcador' ? (
          <View style={styles.oppRow}>
            <Text style={styles.oppLabel}>{match.opponent}</Text>
            <Chip label="+1" wide onPress={() => quickOppPoints('ft')} />
            <Chip label="+2" wide onPress={() => quickOppPoints('fg2')} />
            <Chip label="+3" wide onPress={() => quickOppPoints('fg3')} />
          </View>
        ) : (
          <Pressable
            onPress={() => selectActor({ side: 'them' })}
            accessibilityRole="button"
            style={[styles.oppButton, actor?.side === 'them' && styles.oppButtonActive]}
          >
            <Text style={[styles.oppButtonText, actor?.side === 'them' && { color: COLORS.primaryText }]}>
              RIVAL{oppMode === 'jugadores' ? ' (con dorsal)' : ''}
            </Text>
          </Pressable>
        )}

        {/* --- Acciones --- */}
        <Text style={styles.hint}>
          {actor ? (actor.side === 'us' ? `${numberOf(actor.playerId)} · ${names[actor.playerId] ?? ''}: elige la acción` : `${match.opponent}: elige la acción`) : 'Toca un jugador (o RIVAL) y después la acción'}
        </Text>
        <View style={styles.actions}>
          {actions.map((a) => (
            <Pressable
              key={`${a.type}-${a.made}`}
              onPress={() => onAction(a)}
              disabled={!actor}
              accessibilityRole="button"
              accessibilityLabel={eventLabel({ type: a.type, made: a.made == null ? null : a.made ? 1 : 0 })}
              style={({ pressed }) => [
                styles.action,
                a.tone === 'made' && styles.actionMade,
                a.tone === 'miss' && styles.actionMiss,
                !actor && styles.actionDisabled,
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text style={styles.actionText}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* --- Barra inferior --- */}
      <View style={styles.bottomBar}>
        {subsOn && <BarButton icon="swap-horizontal" label="Cambios" onPress={() => setSubsOpen(true)} />}
        <Pressable onPress={undo} disabled={!lastEvent} style={styles.lastEvent} accessibilityRole="button" accessibilityLabel="Deshacer la última jugada">
          <Ionicons name="arrow-undo" size={20} color={lastEvent ? COLORS.primary : COLORS.border} />
          <Text style={styles.lastEventText} numberOfLines={2}>
            {lastEvent ? `Deshacer: ${describe(lastEvent)}` : 'Sin jugadas todavía'}
          </Text>
        </Pressable>
        <BarButton icon="list" label="Jugadas" onPress={() => router.push({ pathname: '/partido/jugadas/[id]', params: { id: match.id } })} />
      </View>

      {/* --- Ventanas --- */}
      <OpponentNumberPicker
        visible={!!numberFor}
        title={`Dorsal del rival · ${numberFor ? eventLabel({ type: numberFor.action.type, made: numberFor.action.made ? 1 : 0 }) : ''}`}
        usedNumbers={live.opponentNumbers}
        onClose={() => setNumberFor(null)}
        onPick={(n) => {
          const p = numberFor;
          setNumberFor(null);
          if (p) proceed({ ...p, oppNumber: n });
        }}
      />
      <ShotMapModal
        visible={!!shotFor}
        title={shotFor ? eventLabel({ type: shotFor.action.type, made: shotFor.action.made ? 1 : 0 }) : ''}
        type={shotFor && isFieldGoal(shotFor.action.type) ? shotFor.action.type : null}
        onClose={() => setShotFor(null)}
        onPick={(pos) => {
          const p = shotFor;
          setShotFor(null);
          if (p) commit(p, pos);
        }}
      />
      <SubstitutionModal
        visible={subsOpen}
        squad={squad.map((p) => ({ id: p.player_id, number: p.number, name: playerShortName(p), fouls: live.playerFouls[p.player_id] ?? 0 }))}
        onCourt={courtIds}
        onClose={() => setSubsOpen(false)}
        onConfirm={async (ids) => {
          setSubsOpen(false);
          setActor(null);
          await record({ team: 'us', type: 'lineup', extra: { onCourt: ids } });
        }}
      />
      <ActionSheet visible={menuOpen} title="Partido" items={menuItems} onClose={() => setMenuOpen(false)} />
      <ActionSheet visible={clockMenuOpen} title={`Reloj: ${formatClock(remaining)}`} items={clockItems} onClose={() => setClockMenuOpen(false)} />
    </SafeAreaView>
  );
}

function BigButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.bigButton, pressed && { opacity: 0.8 }]} accessibilityRole="button">
      <Text style={styles.bigButtonText}>{label}</Text>
    </Pressable>
  );
}

function SmallLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.smallLink}>
      <Text style={styles.smallLinkText}>{label}</Text>
    </Pressable>
  );
}

function Chip({ label, onPress, wide, a11y }: { label: string; onPress: () => void; wide?: boolean; a11y?: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, wide && styles.chipWide, pressed && { opacity: 0.6 }]}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
    >
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

function BarButton({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.barButton, pressed && { opacity: 0.6 }]} accessibilityRole="button">
      <Ionicons name={icon} size={22} color={COLORS.text} />
      <Text style={styles.barLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.xs,
  },
  menuButton: {
    width: 36,
    alignItems: 'center',
  },
  side: {
    flex: 1,
    alignItems: 'center',
  },
  teamName: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  score: {
    color: COLORS.text,
    fontSize: 38,
    fontWeight: '900',
  },
  fouls: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  bonus: {
    color: COLORS.danger,
  },
  clockBox: {
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    minWidth: 104,
  },
  period: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
  clock: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  body: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  periodPanel: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: SPACING.sm,
    alignItems: 'stretch',
  },
  periodTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  prompt: {
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    gap: SPACING.xs,
  },
  promptTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  promptRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  players: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    justifyContent: 'flex-start',
  },
  player: {
    minHeight: 76,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  playerOut: {
    opacity: 0.45,
  },
  playerNumber: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },
  playerName: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  playerMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  oppRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  oppLabel: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  oppButton: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oppButtonActive: {
    backgroundColor: COLORS.danger,
  },
  oppButtonText: {
    color: COLORS.danger,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
  hint: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  action: {
    width: '32.3%',
    minHeight: 60,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionMade: {
    borderColor: COLORS.success,
  },
  actionMiss: {
    borderColor: COLORS.danger,
  },
  actionDisabled: {
    opacity: 0.4,
  },
  actionText: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  barButton: {
    alignItems: 'center',
    minWidth: 64,
  },
  barLabel: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  lastEvent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    minHeight: 44,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  lastEventText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
  },
  bigButton: {
    minHeight: 52,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigButtonText: {
    color: COLORS.primaryText,
    fontSize: 17,
    fontWeight: '800',
  },
  smallLink: {
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  smallLinkText: {
    color: COLORS.textMuted,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  chip: {
    minWidth: 48,
    minHeight: 44,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWide: {
    minWidth: 64,
  },
  chipText: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
});
