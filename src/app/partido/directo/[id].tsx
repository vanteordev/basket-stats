import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useKeepAwake } from 'expo-keep-awake';
import Ionicons from '@expo/vector-icons/Ionicons';
import FullCourt from '@/components/live/FullCourt';
import { ActionSheet, OpponentNumberPicker, SubstitutionModal, type MenuItem } from '@/components/live/LiveModals';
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
import { periodLengthMs } from '@/lib/stats/engine';
import { getSetting, setSetting } from '@/db/teams';
import { readableTextColor } from '@/lib/colors';
import { EVENT_STAT, eventLabel, formatClock, periodLabel, periodName, type GameEvent, type Side, type StatEventType } from '@/lib/stats/events';
import { otherEnd, ourEndInPeriod, spotFromCourt, type End, type ShotSpot } from '@/lib/stats/fullCourt';
import {
  adjustClock,
  afterPeriod,
  currentRemaining,
  deriveLiveState,
  inBonus,
  needsJumpBall,
  pendingTimeout,
  playerOut,
  startClock,
  stopClock,
  type ClockState,
} from '@/lib/stats/live';
import { playerShortName } from '@/lib/text';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/** Acciones que NO son tiros de campo (esos se apuntan tocando el campo) */
type ActionDef = { type: StatEventType; made?: boolean; label: string; tone?: 'made' | 'miss'; foul?: 'tecnica' | 'antideportiva' };
const ACTIONS: ActionDef[] = [
  { type: 'ft', made: true, label: 'TL', tone: 'made' },
  { type: 'ft', made: false, label: 'TL', tone: 'miss' },
  { type: 'reb_of', label: 'Reb. of.' },
  { type: 'reb_def', label: 'Reb. def.' },
  { type: 'ast', label: 'Asist.' },
  { type: 'tov', label: 'Pérdida' },
  { type: 'stl', label: 'Robo' },
  { type: 'blk', label: 'Tapón' },
  { type: 'foul', label: 'Falta' },
  { type: 'foul', label: 'Técnica', foul: 'tecnica' },
  { type: 'foul', label: 'Antidep.', foul: 'antideportiva' },
  { type: 'foul_drawn', label: 'F. recib.' },
];

/** Datos extra que se guardan con la acción (tipo de falta) */
const actionExtra = (a: ActionDef) => (a.foul ? { foul: a.foul } : undefined);
/** Etiqueta completa de una acción ("Falta técnica", "Tiro libre anotado"…) */
const actionLabel = (a: ActionDef) => eventLabel({ type: a.type, made: a.made == null ? null : a.made ? 1 : 0, extra: a.foul ? JSON.stringify({ foul: a.foul }) : null });

type Actor = { side: 'us'; playerId: string } | { side: 'them' };
/** Quién ha tirado (tras tocar el campo) */
type Shooter = { side: 'us'; playerId: string } | { side: 'them'; oppNumber: string | null };
/** Después del tiro: asistencia (si entra) o rebote (si falla) */
type Prompt = { kind: 'ast'; scorer: string | null } | { kind: 'reb'; shooterSide: Side } | null;
/** Dorsal del rival pendiente: para un tiro del campo o para otra acción */
type NumberRequest = { kind: 'shot' } | { kind: 'action'; action: ActionDef } | null;

/** A partir de este lado corto, es una tablet: se pide horizontal */
const TABLET_MIN_SIDE = 600;
const sideKey = (matchId: string) => `live_side:${matchId}`;

/**
 * Funcionalidad 2 — Partido en directo (rediseño 2026-11-25, PROYECTO.md §4.1.3):
 * - El CAMPO COMPLETO está siempre a la vista. Un tiro de campo: tocar el campo donde fue (la app
 *   sabe si es de 2 o de 3 y de qué equipo, por la mitad) → elegir quién tiró → Anotado / Fallado →
 *   asistencia (si entra) o rebote (si falla). Tocar otro punto mueve la marca.
 * - Tiros libres y demás acciones: jugador (o RIVAL) → acción.
 * - Tablet: en horizontal (campo a la izquierda, jugadores y acciones a la derecha). Móvil: en
 *   vertical, con el campo también en vertical. Si el sistema no deja girar, se adapta a la forma.
 * Todo se guarda al momento (jugada a jugada, con hora real).
 */
export default function PartidoDirecto() {
  useKeepAwake(); // pantalla siempre encendida durante el partido
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team } = useCurrentTeam();
  const { width, height } = useWindowDimensions();

  const [match, setMatch] = useState<Match | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [clock, setClock] = useState<ClockState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [startEnd, setStartEnd] = useState<End>('B');
  const [spot, setSpot] = useState<ShotSpot | null>(null);
  const [shooter, setShooter] = useState<Shooter | null>(null);
  const [actor, setActor] = useState<Actor | null>(null);
  const [prompt, setPrompt] = useState<Prompt>(null);
  const [numberFor, setNumberFor] = useState<NumberRequest>(null);
  const [subsOpen, setSubsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [clockMenuOpen, setClockMenuOpen] = useState(false);
  const [courtBox, setCourtBox] = useState({ w: 0, h: 0 });
  /** Tiempo muerto en curso: la pantalla queda en pausa hasta "Reanudar" */
  const [paused, setPaused] = useState<{ side: Side; wasRunning: boolean; eventId: string | null } | null>(null);
  const [timeoutMenuOpen, setTimeoutMenuOpen] = useState(false);
  const buzzerFired = useRef(false);

  const load = useCallback(async () => {
    if (!id) return;
    const [m, evs, sq, side] = await Promise.all([getMatch(db, id), listEvents(db, id), getMatchSquad(db, id), getSetting(db, sideKey(id))]);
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
    const c = clockOf(m);
    setClock(c);
    // Si se cerró la app durante un tiempo muerto, sigue en pausa
    const tm = pendingTimeout(evs, c);
    setPaused(tm ? { side: tm, wasRunning: false, eventId: null } : null);
    setStartEnd(side === 'A' ? 'A' : 'B');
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

  // --- Datos derivados ------------------------------------------------------------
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
  const ourEnd = ourEndInPeriod(startEnd, clock.period, match.periods);
  const askJumpBall = needsJumpBall(events, clock, periodLengthMs(1, ctx));

  const tablet = Math.min(width, height) >= TABLET_MIN_SIDE;
  // La disposición sigue a la forma real de la pantalla (iOS puede no dejar girar)
  const landscape = width > height;

  // --- Registrar ----------------------------------------------------------------
  const record = async (e: Omit<NewEvent, 'period' | 'clockMs'>) => {
    const ev = await addEvent(db, match.id, { ...e, period: clock.period, clockMs: currentRemaining(clock) });
    setEvents((prev) => [...prev, ev]);
    return ev;
  };

  const clearShot = () => {
    setSpot(null);
    setShooter(null);
  };

  // 1) Tocar el campo: nueva marca (si ya había una y aún no se ha apuntado, se mueve)
  const onCourtTap = (l: number, a: number) => {
    if (live.periodEnded) return;
    const s = spotFromCourt(l, a, ourEnd);
    setPrompt(null);
    setActor(null);
    setSpot(s);
    // Rival: en "equipo" y "solo marcador" no hay que elegir quién; con dorsales, se elige en el panel
    setShooter(s.side === 'them' && oppMode !== 'jugadores' ? { side: 'them', oppNumber: null } : null);
  };

  // 3) Anotado / fallado
  const shotResult = async (made: boolean) => {
    if (!spot || !shooter) return;
    const s = spot;
    const sh = shooter;
    clearShot();
    await record({
      team: sh.side,
      type: s.points === 3 ? 'fg3' : 'fg2',
      made,
      playerId: sh.side === 'us' ? sh.playerId : null,
      oppNumber: sh.side === 'them' ? sh.oppNumber : null,
      x: s.x,
      y: s.y,
    });
    if (made && sh.side === 'us' && has('ast')) setPrompt({ kind: 'ast', scorer: sh.playerId });
    else if (!made && (has('reb_of') || has('reb_def'))) setPrompt({ kind: 'reb', shooterSide: sh.side });
  };

  // Otras acciones: jugador (o RIVAL) → acción
  const onAction = (a: ActionDef) => {
    if (!actor) return;
    if (actor.side === 'them') {
      if (oppMode === 'jugadores') setNumberFor({ kind: 'action', action: a });
      else {
        record({ team: 'them', type: a.type, made: a.made ?? null, extra: actionExtra(a) });
        setActor(null);
      }
      return;
    }
    record({ team: 'us', type: a.type, made: a.made ?? null, playerId: actor.playerId, extra: actionExtra(a) });
    setActor(null);
  };

  // Tocar un jugador: si hay una marca de tiro nuestra, es el tirador; si no, elige para otra acción
  const onPlayer = (pid: string) => {
    if (spot) {
      if (spot.side === 'us') setShooter({ side: 'us', playerId: pid });
      return;
    }
    setPrompt(null);
    setActor((cur) => (cur?.side === 'us' && cur.playerId === pid ? null : { side: 'us', playerId: pid }));
  };

  const onRival = () => {
    if (spot) return;
    setPrompt(null);
    setActor((cur) => (cur?.side === 'them' ? null : { side: 'them' }));
  };

  const undo = async () => {
    const last = [...events].reverse().find((e) => e.type !== 'period_start' && e.type !== 'period_end' && e.type !== 'jump_ball');
    if (!last) return;
    await deleteEvent(db, match.id, last.id);
    setEvents((prev) => prev.filter((e) => e.id !== last.id));
    setPrompt(null);
  };

  const swapSides = async () => {
    const next = otherEnd(startEnd);
    setStartEnd(next);
    clearShot();
    await setSetting(db, sideKey(match.id), next);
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
    clearShot();
    setPrompt(null);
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

  /** Salto inicial: se apunta quién lo gana y arranca el reloj */
  const jumpBall = async (side: Side | null) => {
    if (side) await record({ team: side, type: 'jump_ball' });
    await updateClock(startClock(clock));
  };

  /** Tiempo muerto: se para el reloj y la pantalla queda en pausa hasta "Reanudar" */
  const timeout = async (side: Side) => {
    const wasRunning = running;
    if (wasRunning) await updateClock(stopClock(clock));
    clearShot();
    setActor(null);
    setPrompt(null);
    const ev = await record({ team: side, type: 'timeout' });
    setPaused({ side, wasRunning, eventId: ev.id });
  };

  const resume = async () => {
    setPaused(null);
    if (!live.periodEnded) await updateClock(startClock(clock));
  };

  /** El tiempo muerto fue un error: se borra y el reloj vuelve a como estaba */
  const cancelTimeout = async () => {
    const p = paused;
    setPaused(null);
    if (!p) return;
    const evId = p.eventId ?? [...events].reverse().find((e) => e.type === 'timeout')?.id;
    if (evId) {
      await deleteEvent(db, match.id, evId);
      setEvents((prev) => prev.filter((e) => e.id !== evId));
    }
    if (p.wasRunning && !live.periodEnded) await updateClock(startClock(clock));
  };

  const benchTechnical = (side: Side) => record({ team: side, type: 'foul', extra: { foul: 'tecnica', bench: true } });

  const timeoutItems: MenuItem[] = [
    { label: `Tiempo muerto de ${team.name}`, onPress: () => timeout('us') },
    { label: `Tiempo muerto de ${match.opponent}`, onPress: () => timeout('them') },
  ];

  const menuItems: MenuItem[] = [
    ...(has('timeouts') ? timeoutItems : []),
    ...(has('foul')
      ? [
          { label: `Técnica al banquillo de ${team.name}`, onPress: () => benchTechnical('us') },
          ...(oppMode !== 'marcador' ? [{ label: `Técnica al banquillo de ${match.opponent}`, onPress: () => benchTechnical('them') }] : []),
        ]
      : []),
    { label: 'Cambiar de lado en el campo', onPress: swapSides },
    { label: 'Ajustar reloj', onPress: () => setClockMenuOpen(true) },
    ...(live.periodEnded ? [] : [{ label: `Terminar ${periodName(clock.period, match.periods).toLowerCase()} ahora`, onPress: endPeriodNow }]),
    { label: 'Jugada a jugada', onPress: () => router.push({ pathname: '/partido/jugadas/[id]', params: { id: match.id } }) },
    { label: 'Finalizar partido', onPress: confirmFinish, danger: true },
    { label: 'Salir (el partido queda guardado)', onPress: () => router.back() },
  ];

  const clockItems: MenuItem[] = [
    { label: '+ 10 segundos', onPress: () => updateClock(adjustClock(clock, 10_000, ctx)) },
    { label: '+ 1 segundo', onPress: () => updateClock(adjustClock(clock, 1_000, ctx)) },
    { label: '− 1 segundo', onPress: () => updateClock(adjustClock(clock, -1_000, ctx)) },
    { label: '− 10 segundos', onPress: () => updateClock(adjustClock(clock, -10_000, ctx)) },
    { label: '− 1 minuto', onPress: () => updateClock(adjustClock(clock, -60_000, ctx)) },
  ];

  const lastEvent = [...events].reverse().find((e) => e.type !== 'period_start' && e.type !== 'period_end' && e.type !== 'jump_ball');
  const describe = (e: GameEvent) => {
    const who = e.team === 'us' ? (e.player_id ? names[e.player_id] ?? '' : team.name) : `${match.opponent}${e.opp_number ? ` #${e.opp_number}` : ''}`;
    return e.type === 'lineup' ? 'Cambio' : `${eventLabel(e)} · ${who}`;
  };
  const after = afterPeriod(clock.period, match.periods, live.score);
  const teamColor = team.color;
  const shotName = spot ? `Tiro de ${spot.points}` : '';

  // --- Piezas -------------------------------------------------------------------
  const playerButton = (pid: string) => {
    const selected = (actor?.side === 'us' && actor.playerId === pid) || (shooter?.side === 'us' && shooter.playerId === pid);
    const fouls = live.playerFouls[pid] ?? 0;
    const out = playerOut(live, pid);
    // Con una marca del rival, nuestros jugadores no tiran
    const dimmed = spot?.side === 'them';
    const fg = selected ? readableTextColor(teamColor) : undefined;
    return (
      <Pressable
        key={pid}
        onPress={() => onPlayer(pid)}
        disabled={dimmed}
        accessibilityRole="button"
        accessibilityLabel={`Jugador ${numberOf(pid)} ${names[pid] ?? ''}`}
        style={({ pressed }) => [
          styles.player,
          landscape ? styles.playerGrid : styles.playerColumn,
          selected && { backgroundColor: teamColor, borderColor: teamColor },
          spot?.side === 'us' && !shooter && styles.playerCall,
          (out || dimmed) && styles.playerOut,
          pressed && { opacity: 0.7 },
        ]}
      >
        <Text style={[styles.playerNumber, fg && { color: fg }]}>{numberOf(pid)}</Text>
        <Text style={[styles.playerName, fg && { color: fg }]} numberOfLines={1}>
          {names[pid] ?? ''}
        </Text>
        <Text style={[styles.playerMeta, fg && { color: fg }]}>
          {live.playerPoints[pid] ?? 0}p{has('foul') ? ` · ${out === 'disqualified' ? 'DESC' : out === 'fouls' ? 'ELIM' : `${fouls}F`}` : ''}
        </Text>
      </Pressable>
    );
  };

  const rivalButton =
    oppMode === 'marcador' ? (
      <Pressable
        onPress={() => record({ team: 'them', type: 'ft', made: true })}
        disabled={!!spot}
        accessibilityRole="button"
        accessibilityLabel="Tiro libre del rival"
        style={[styles.rival, !!spot && styles.playerOut]}
      >
        <Text style={styles.rivalText}>{match.opponent} +1 TL</Text>
      </Pressable>
    ) : (
      <Pressable
        onPress={onRival}
        disabled={!!spot}
        accessibilityRole="button"
        accessibilityLabel="Rival"
        style={[styles.rival, actor?.side === 'them' && styles.rivalActive, !!spot && styles.playerOut]}
      >
        <Text style={[styles.rivalText, actor?.side === 'them' && { color: '#FFFFFF' }]} numberOfLines={1}>
          Rival
        </Text>
      </Pressable>
    );

  // Panel de abajo / de la derecha: lo que toca hacer ahora
  const panel = (() => {
    if (live.periodEnded) {
      return (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Fin del {periodName(clock.period, match.periods).toLowerCase()}</Text>
          {after === 'next_period' && <BigButton label={`Empezar ${periodName(clock.period + 1, match.periods).toLowerCase()}`} onPress={nextPeriod} />}
          {after === 'overtime' && (
            <>
              <BigButton label="Jugar prórroga" onPress={nextPeriod} />
              <SmallLink label="Terminar con empate" onPress={confirmFinish} />
            </>
          )}
          {after === 'finish' && <BigButton label="Finalizar partido" onPress={confirmFinish} />}
          <SmallLink label="Seguir en este periodo (deshacer el final)" onPress={reopenPeriod} />
        </View>
      );
    }

    if (spot) {
      const quitar = <SecondaryButton icon="close" label="Quitar punto" onPress={clearShot} />;
      // 2) ¿Quién tiró?
      if (!shooter) {
        if (spot.side === 'them') {
          return (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{shotName} del rival: ¿qué dorsal?</Text>
              <View style={styles.chipRow}>
                {live.opponentNumbers.map((n) => (
                  <Chip key={n} label={n} a11y={`Dorsal ${n}`} onPress={() => setShooter({ side: 'them', oppNumber: n })} />
                ))}
                <Chip label="Otro…" wide onPress={() => setNumberFor({ kind: 'shot' })} />
                <Chip label="Sin dorsal" wide onPress={() => setShooter({ side: 'them', oppNumber: null })} />
              </View>
              {quitar}
            </View>
          );
        }
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{shotName}: ¿quién lo tiró?</Text>
            <Text style={styles.cardHint}>Toca el jugador. Si el punto no está bien, toca otro sitio del campo.</Text>
            {quitar}
          </View>
        );
      }
      // 3) ¿Anotado o fallado?
      const who =
        shooter.side === 'us'
          ? `${numberOf(shooter.playerId)} · ${names[shooter.playerId] ?? ''}`
          : `${match.opponent}${shooter.oppNumber ? ` #${shooter.oppNumber}` : ''}`;
      return (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {shotName} · {who}
          </Text>
          <View style={styles.resultRow}>
            <ResultButton label="Anotado" tone="made" onPress={() => shotResult(true)} />
            {/* Con "solo marcador" el rival solo suma puntos */}
            {!(shooter.side === 'them' && oppMode === 'marcador') && <ResultButton label="Fallado" tone="miss" onPress={() => shotResult(false)} />}
          </View>
          {quitar}
        </View>
      );
    }

    // 4) Después del tiro: asistencia o rebote (se cierra solo al elegir)
    if (prompt?.kind === 'ast') {
      return (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>¿Asistencia?</Text>
          <View style={styles.chipRow}>
            {courtIds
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
            <Chip label="Sin asistencia" wide onPress={() => setPrompt(null)} />
          </View>
        </View>
      );
    }
    if (prompt?.kind === 'reb') {
      const ours = prompt.shooterSide === 'us' ? 'reb_of' : 'reb_def';
      const theirs = prompt.shooterSide === 'us' ? 'reb_def' : 'reb_of';
      return (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>¿Rebote?</Text>
          <View style={styles.chipRow}>
            {has(ours) &&
              courtIds.map((pid) => (
                <Chip
                  key={pid}
                  label={numberOf(pid)}
                  a11y={`Rebote de ${numberOf(pid)}`}
                  onPress={() => {
                    setPrompt(null);
                    record({ team: 'us', type: ours, playerId: pid });
                  }}
                />
              ))}
            {oppMode !== 'marcador' && has(theirs) && (
              <Chip
                label="Rival"
                a11y="Rebote del rival"
                wide
                onPress={() => {
                  setPrompt(null);
                  record({ team: 'them', type: theirs });
                }}
              />
            )}
            <Chip label="Fuera" a11y="Balón fuera, sin rebote" wide onPress={() => setPrompt(null)} />
          </View>
        </View>
      );
    }

    // Normal: acciones del jugador elegido (o indicación)
    return (
      <View style={styles.card}>
        <Text style={styles.cardHint}>
          {actor
            ? actor.side === 'us'
              ? `${numberOf(actor.playerId)} · ${names[actor.playerId] ?? ''}: elige la acción`
              : `${match.opponent}: elige la acción`
            : 'Tiro: toca el campo donde fue. Otras acciones: toca un jugador.'}
        </Text>
        <View style={styles.actions}>
          {actions.map((a) => (
            <Pressable
              key={`${a.type}-${a.made}-${a.foul ?? ''}`}
              onPress={() => onAction(a)}
              disabled={!actor}
              accessibilityRole="button"
              accessibilityLabel={actionLabel(a)}
              style={({ pressed }) => [
                styles.action,
                landscape ? styles.actionLandscape : styles.actionPortrait,
                a.tone === 'made' && styles.actionMade,
                a.tone === 'miss' && styles.actionMiss,
                !actor && styles.actionDisabled,
                pressed && { opacity: 0.6 },
              ]}
            >
              <View style={styles.actionContent}>
                {a.tone && <Ionicons name={a.tone === 'made' ? 'checkmark' : 'close'} size={16} color={a.tone === 'made' ? COLORS.success : COLORS.danger} />}
                <Text style={styles.actionText}>{a.label}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    );
  })();

  const court = (
    <View testID="court-area" style={styles.courtArea} onLayout={(e: LayoutChangeEvent) => setCourtBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {courtBox.w > 0 && (
        <FullCourt
          maxWidth={courtBox.w}
          maxHeight={courtBox.h}
          orientation={landscape ? 'horizontal' : 'vertical'}
          ourEnd={ourEnd}
          ourName={team.name}
          ourColor={teamColor}
          rivalName={match.opponent}
          spot={spot}
          onTap={onCourtTap}
          onSwap={swapSides}
        />
      )}
    </View>
  );

  const scoreboard = (
    <View style={[styles.scoreboard, landscape && styles.scoreboardCompact]}>
      <Pressable onPress={() => setMenuOpen(true)} hitSlop={10} accessibilityLabel="Menú del partido" style={styles.menuButton}>
        <Ionicons name="menu" size={26} color={COLORS.text} />
      </Pressable>
      <View style={styles.side}>
        <Text style={styles.teamName} numberOfLines={1}>
          {team.name}
        </Text>
        <Text style={[styles.score, landscape && styles.scoreCompact]}>{live.score.us}</Text>
        <Text style={[styles.fouls, inBonus(live.teamFouls.us) && styles.bonus]}>
          F {live.teamFouls.us}
          {has('timeouts') ? ` · TM ${live.timeouts.us}` : ''}
        </Text>
      </View>
      <Pressable onPress={toggleClock} onLongPress={() => setClockMenuOpen(true)} style={styles.clockBox} accessibilityLabel={running ? 'Parar reloj' : 'Arrancar reloj'}>
        <Text style={styles.period}>{periodLabel(clock.period, match.periods)}</Text>
        <Text style={[styles.clock, running && { color: COLORS.primary }]}>{formatClock(remaining)}</Text>
        <Ionicons name={running ? 'pause' : 'play'} size={20} color={live.periodEnded ? COLORS.border : COLORS.text} />
      </Pressable>
      <View style={styles.side}>
        <Text style={styles.teamName} numberOfLines={1}>
          {match.opponent}
        </Text>
        <Text style={[styles.score, landscape && styles.scoreCompact]}>{live.score.them}</Text>
        <Text style={[styles.fouls, inBonus(live.teamFouls.them) && styles.bonus]}>
          F {live.teamFouls.them}
          {has('timeouts') ? ` · TM ${live.timeouts.them}` : ''}
        </Text>
      </View>
    </View>
  );

  const bottomBar = (
    <View style={styles.bottomBar}>
      {subsOn && <BarButton icon="swap-horizontal" label="Cambios" onPress={() => setSubsOpen(true)} />}
      {has('timeouts') && <BarButton icon="pause-circle-outline" label="T. muerto" onPress={() => setTimeoutMenuOpen(true)} />}
      <Pressable onPress={undo} disabled={!lastEvent} style={styles.lastEvent} accessibilityRole="button" accessibilityLabel="Deshacer la última jugada">
        <Ionicons name="arrow-undo" size={20} color={lastEvent ? COLORS.primary : COLORS.border} />
        <Text style={styles.lastEventText} numberOfLines={2}>
          {lastEvent ? `Deshacer: ${describe(lastEvent)}` : 'Sin jugadas todavía'}
        </Text>
      </Pressable>
      <BarButton icon="list" label="Jugadas" onPress={() => router.push({ pathname: '/partido/jugadas/[id]', params: { id: match.id } })} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      {/* Tablet: se pide horizontal. Móvil: vertical (el campo también va en vertical) */}
      <Stack.Screen options={{ headerShown: false, orientation: tablet ? 'landscape' : 'portrait' }} />
      {scoreboard}

      {landscape ? (
        <View style={styles.landscapeBody}>
          {court}
          <View style={[styles.sidePanel, { width: Math.min(460, Math.max(320, width * 0.36)) }]}>
            <ScrollView contentContainerStyle={styles.sidePanelContent} keyboardShouldPersistTaps="handled">
              <View style={styles.playersGrid}>{courtIds.map(playerButton)}</View>
              {rivalButton}
              {panel}
            </ScrollView>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.portraitBody}>
            {court}
            <ScrollView style={styles.playersColumn} contentContainerStyle={styles.playersColumnContent}>
              {courtIds.map(playerButton)}
              {rivalButton}
            </ScrollView>
          </View>
          <View style={styles.portraitPanel}>{panel}</View>
        </>
      )}

      {bottomBar}

      {/* --- Ventanas --- */}
      <OpponentNumberPicker
        visible={!!numberFor}
        title={numberFor?.kind === 'action' ? `Dorsal del rival · ${actionLabel(numberFor.action)}` : `Dorsal del rival · ${shotName}`}
        usedNumbers={live.opponentNumbers}
        onClose={() => setNumberFor(null)}
        onPick={(n) => {
          const req = numberFor;
          setNumberFor(null);
          if (!req) return;
          if (req.kind === 'shot') setShooter({ side: 'them', oppNumber: n });
          else {
            record({ team: 'them', type: req.action.type, made: req.action.made ?? null, oppNumber: n, extra: actionExtra(req.action) });
            setActor(null);
          }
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
      <ActionSheet visible={timeoutMenuOpen} title="Tiempo muerto" items={timeoutItems} onClose={() => setTimeoutMenuOpen(false)} />

      {/* --- Salto inicial y pausa: encima de todo, con el partido visible detrás pero sin poder tocarlo --- */}
      {askJumpBall && !live.periodEnded && (
        <Overlay testID="jump-ball-overlay">
          <Text style={styles.overlayTitle}>Salto inicial</Text>
          <Text style={styles.overlayText}>¿Quién gana el salto? Al marcarlo empieza el reloj.</Text>
          <View style={styles.overlayChoices}>
            <OverlayButton label={team.name} color={teamColor} onPress={() => jumpBall('us')} />
            <OverlayButton label={match.opponent} color="#5B6B7F" onPress={() => jumpBall('them')} />
          </View>
          <SmallLink label="Empezar sin indicarlo" onPress={() => jumpBall(null)} />
        </Overlay>
      )}
      {paused && (
        <Overlay testID="pause-overlay">
          <View style={styles.overlayIcon}>
            <Ionicons name="pause-circle" size={44} color={COLORS.primary} />
          </View>
          <Text style={styles.overlayTitle}>Partido pausado</Text>
          <Text style={styles.overlayText}>Tiempo muerto de {paused.side === 'us' ? team.name : match.opponent}</Text>
          <BigButton label="Reanudar" onPress={resume} />
          <SmallLink label="Ha sido un error: quitar el tiempo muerto" onPress={cancelTimeout} />
        </Overlay>
      )}
      <ActionSheet visible={clockMenuOpen} title={`Reloj: ${formatClock(remaining)}`} items={clockItems} onClose={() => setClockMenuOpen(false)} />
    </SafeAreaView>
  );
}

/**
 * Capa por encima del partido: fondo translúcido (se ve el partido detrás) que no deja tocar nada
 * de debajo, y una tarjeta en el centro.
 */
function Overlay({ children, testID }: { children: React.ReactNode; testID?: string }) {
  return (
    <View testID={testID} style={styles.overlay} onStartShouldSetResponder={() => true} accessibilityViewIsModal>
      <View style={styles.overlayCard}>{children}</View>
    </View>
  );
}

function OverlayButton({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Gana el salto ${label}`}
      style={({ pressed }) => [styles.overlayButton, { backgroundColor: color }, pressed && { opacity: 0.8 }]}
    >
      <Text style={[styles.overlayButtonText, { color: readableTextColor(color) }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

function BigButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.bigButton, pressed && { opacity: 0.8 }]} accessibilityRole="button">
      <Text style={styles.bigButtonText}>{label}</Text>
    </Pressable>
  );
}

function ResultButton({ label, tone, onPress }: { label: string; tone: 'made' | 'miss'; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.result, { backgroundColor: tone === 'made' ? COLORS.success : COLORS.danger }, pressed && { opacity: 0.8 }]}
    >
      <Ionicons name={tone === 'made' ? 'checkmark' : 'close'} size={24} color="#FFFFFF" />
      <Text style={styles.resultText}>{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={18} color={COLORS.text} />
      <Text style={styles.secondaryText}>{label}</Text>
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

const styles = createStyles({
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
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.xs,
  },
  scoreboardCompact: {
    paddingVertical: 2,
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
    fontSize: 36,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  scoreCompact: {
    fontSize: 32,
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
    paddingVertical: 2,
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
  // --- Disposición ---
  landscapeBody: {
    flex: 1,
    flexDirection: 'row',
    gap: SPACING.sm,
    padding: SPACING.sm,
  },
  portraitBody: {
    flex: 1,
    flexDirection: 'row',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.xs,
    paddingTop: SPACING.xs,
  },
  courtArea: {
    flex: 1,
    justifyContent: 'center',
  },
  sidePanel: {
    alignSelf: 'stretch',
  },
  sidePanelContent: {
    gap: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  playersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  playersColumn: {
    width: 104,
    flexGrow: 0,
  },
  playersColumnContent: {
    gap: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  portraitPanel: {
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  // --- Jugadores ---
  player: {
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  playerGrid: {
    width: '31.8%',
    minHeight: 66,
  },
  playerColumn: {
    minHeight: 58,
  },
  playerCall: {
    borderColor: COLORS.primary,
  },
  playerOut: {
    opacity: 0.4,
  },
  playerNumber: {
    color: COLORS.text,
    fontSize: 22,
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
  rival: {
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  rivalActive: {
    backgroundColor: COLORS.danger,
  },
  rivalText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '900',
  },
  // --- Panel ---
  card: {
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  cardHint: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  result: {
    flex: 1,
    minHeight: 58,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    gap: SPACING.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  secondary: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.fill,
    paddingHorizontal: SPACING.md,
    alignSelf: 'center',
  },
  secondaryText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    justifyContent: 'center',
  },
  chip: {
    minWidth: 52,
    minHeight: 48,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWide: {
    minWidth: 72,
  },
  chipText: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  action: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLandscape: {
    width: '31.8%',
  },
  actionPortrait: {
    width: '18.9%',
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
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
    fontSize: 15,
    fontWeight: '800',
  },
  // --- Barra inferior ---
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  barButton: {
    alignItems: 'center',
    minWidth: 64,
    minHeight: 44,
    justifyContent: 'center',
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
    minHeight: 44,
    justifyContent: 'center',
  },
  smallLinkText: {
    color: COLORS.textMuted,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  overlayCard: {
    width: '100%',
    maxWidth: 420,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    gap: SPACING.md,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  overlayIcon: {
    alignItems: 'center',
  },
  overlayTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  overlayText: {
    color: COLORS.textMuted,
    fontSize: 15,
    textAlign: 'center',
  },
  overlayChoices: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  overlayButton: {
    flex: 1,
    minHeight: 64,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.sm,
  },
  overlayButtonText: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
});
