import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { WebView as RNWebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import * as ImagePicker from 'expo-image-picker';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import SmallButton from '@/components/SmallButton';
import { ChipGroup, Field, TextField } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { listEvents, saveVideo } from '@/db/events';
import { getMatch, getMatchSquad, type Match } from '@/db/matches';
import { eventLabel, eventPoints, formatClock, periodLabel, type GameEvent } from '@/lib/stats/events';
import { playerShortName } from '@/lib/text';
import { LINKS } from '@/lib/legal/documents';
import { openLink } from '@/lib/support';
import { computeOffset, drivePreviewUrl, formatVideoTime, parseVideoUrl, videoSecondsFor, youtubePlayerHtml, type VideoSource } from '@/lib/video';
import { COLORS, createStyles, MAX_CONTENT_WIDTH, RADIUS, SPACING } from '@/theme';
import { withLockPaused } from '@/lib/lock/pause';

/**
 * Los tipos de react-native-webview no encajan con los de React 19 (las props salen como `never`).
 * Se tipa explícitamente: mismo componente, mismas props.
 */
type WebViewHandle = { injectJavaScript: (js: string) => void };
const WebView = RNWebView as unknown as React.ComponentType<WebViewProps & { ref?: React.Ref<WebViewHandle> }>;

/** Saltar a un segundo en el reproductor nativo (la API de expo-video se usa asignando currentTime) */
function seekPlayer(p: VideoPlayer, seconds: number) {
  p.currentTime = seconds;
  p.play();
}

const FILTERS = [
  { value: 'todas', label: 'Todas' },
  { value: 'canastas', label: 'Canastas' },
  { value: 'us', label: 'Nosotros' },
  { value: 'them', label: 'Rival' },
] as const;

/**
 * v2 (funcionalidad 15) — Vídeo enlazado y sincronizado. El vídeo NO se guarda en la app: se
 * enlaza (YouTube, Drive) o se elige del móvil. Se sincroniza un único punto (p. ej. el salto
 * inicial) y después tocar una jugada salta a ese momento del vídeo.
 */
export default function VideoPartido() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team } = useCurrentTeam();
  const { width } = useWindowDimensions();
  const [match, setMatch] = useState<Match | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [url, setUrl] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('todas');
  const [refId, setRefId] = useState<string | null>(null);
  const webRef = useRef<WebViewHandle>(null);

  const source: VideoSource | null = parseVideoUrl(match?.video_url);
  const nativeUri = source && (source.kind === 'file' || source.kind === 'url') ? source.uri : null;
  const player = useVideoPlayer(nativeUri, (p) => {
    p.timeUpdateEventInterval = 0.5;
  });

  useEffect(() => {
    const sub = player.addListener('timeUpdate', (e) => setCurrentTime(e.currentTime));
    return () => sub.remove();
  }, [player]);

  const load = useCallback(async () => {
    if (!id) return;
    const [m, evs, sq] = await Promise.all([getMatch(db, id), listEvents(db, id), getMatchSquad(db, id)]);
    setMatch(m);
    setEvents(evs);
    setNames(Object.fromEntries(sq.map((p) => [p.player_id, `${p.number} ${playerShortName(p)}`])));
    setUrl(m?.video_url && !m.video_url.startsWith('file') ? m.video_url : '');
    // Punto de sincronización por defecto: el salto inicial (si se apuntó) o el inicio del partido
    setRefId((cur) => cur ?? evs.find((e) => e.type === 'jump_ball')?.id ?? evs.find((e) => e.type === 'period_start')?.id ?? evs[0]?.id ?? null);
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!match || !team) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const videoWidth = Math.min(width - SPACING.lg * 2, MAX_CONTENT_WIDTH);
  const videoHeight = (videoWidth * 9) / 16;
  const offset = match.video_offset_ms;
  const synced = offset != null;
  const refEvent = events.find((e) => e.id === refId) ?? null;
  const canSeek = source?.kind === 'youtube' || source?.kind === 'file' || source?.kind === 'url';

  const setVideo = async (value: string | null) => {
    // Cambiar de vídeo invalida la sincronización
    await saveVideo(db, match.id, value, null);
    setCurrentTime(0);
    load();
  };

  const useLink = () => {
    if (!parseVideoUrl(url)) {
      Alert.alert('Enlace no reconocido', 'Pega un enlace de YouTube, de Google Drive o de un vídeo .mp4.');
      return;
    }
    setVideo(url.trim());
  };

  const pickFromPhone = async () => {
    const r = await withLockPaused(() => ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: 1 }));
    if (!r.canceled && r.assets?.[0]) setVideo(r.assets[0].uri);
  };

  const seek = (seconds: number) => {
    if (source?.kind === 'youtube') webRef.current?.injectJavaScript(`window.seekTo(${seconds}); true;`);
    else if (nativeUri) {
      seekPlayer(player, seconds);
    }
  };

  const syncHere = async () => {
    if (!refEvent) return;
    await saveVideo(db, match.id, match.video_url, computeOffset(currentTime, refEvent.wall_time));
    load();
  };

  const nudge = async (deltaSec: number) => {
    if (offset == null) return;
    await saveVideo(db, match.id, match.video_url, offset + deltaSec * 1000);
    load();
  };

  const who = (e: GameEvent) =>
    e.team === 'us' ? (e.player_id ? names[e.player_id] ?? '' : team.name) : `${match.opponent}${e.opp_number ? ` #${e.opp_number}` : ''}`;

  const playable = events
    .filter((e) => e.type !== 'period_start' && e.type !== 'lineup')
    .filter((e) => (filter === 'canastas' ? eventPoints(e) > 0 : filter === 'us' ? e.team === 'us' : filter === 'them' ? e.team === 'them' : true));

  return (
    <Screen>
      {/* --- Elegir vídeo --- */}
      <Field label="Enlace del vídeo" hint="YouTube (también directos), Google Drive o un .mp4">
        <TextField value={url} onChangeText={setUrl} placeholder="https://youtu.be/…" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
      </Field>
      <View style={styles.row}>
        <SmallButton label="Usar enlace" onPress={useLink} />
        <SmallButton label="Vídeo del móvil" icon="phone-portrait-outline" onPress={pickFromPhone} />
        {match.video_url && <SmallButton label="Quitar" variant="danger" onPress={() => setVideo(null)} />}
      </View>

      {/* --- Reproductor --- */}
      {source?.kind === 'youtube' && (
        <View style={[styles.player, { width: videoWidth, height: videoHeight }]}>
          <WebView
            ref={webRef}
            originWhitelist={['*']}
            source={{ html: youtubePlayerHtml(source.id), baseUrl: 'https://basketstats.app' }}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            javaScriptEnabled
            onMessage={(e: WebViewMessageEvent) => {
              try {
                const msg = JSON.parse(e.nativeEvent.data) as { type: string; t?: number };
                if (msg.type === 'time' && typeof msg.t === 'number') setCurrentTime(msg.t);
              } catch {
                // mensaje no válido: ignorar
              }
            }}
          />
        </View>
      )}
      {(source?.kind === 'youtube' || source?.kind === 'drive') && (
        <Text style={styles.thirdParty}>
          {source.kind === 'youtube'
            ? 'El vídeo se reproduce con YouTube. Al usarlo aceptas las '
            : 'El vídeo se abre con Google Drive. '}
          {source.kind === 'youtube' && (
            <Text style={styles.thirdPartyLink} accessibilityRole="link" onPress={() => openLink(LINKS.youtubeTerms.url)}>
              Condiciones de servicio de YouTube
            </Text>
          )}
          {source.kind === 'youtube' ? ', y se aplica la ' : 'Se aplica la '}
          <Text style={styles.thirdPartyLink} accessibilityRole="link" onPress={() => openLink(LINKS.googlePrivacy.url)}>
            Política de privacidad de Google
          </Text>
          .
        </Text>
      )}
      {source?.kind === 'drive' && (
        <>
          <View style={[styles.player, { width: videoWidth, height: videoHeight }]}>
            <WebView originWhitelist={['*']} source={{ uri: drivePreviewUrl(source.id) }} allowsInlineMediaPlayback />
          </View>
          <Notice variant="warning">
            Desde Google Drive se puede ver el vídeo, pero la app no puede saltar a cada jugada. Para sincronizar, descárgalo al
            móvil y elige «Vídeo del móvil», o súbelo a YouTube (puede ser oculto).
          </Notice>
        </>
      )}
      {nativeUri && <VideoView player={player} style={[styles.player, { width: videoWidth, height: videoHeight }]} nativeControls contentFit="contain" />}
      {!source && <Notice variant="info">Enlaza el vídeo del partido para ver cada jugada con un toque.</Notice>}

      {/* --- Sincronizar --- */}
      {canSeek && events.length > 0 && (
        <View style={styles.sync}>
          <Text style={styles.title}>{synced ? 'Vídeo sincronizado' : 'Sincronizar (una sola vez)'}</Text>
          <Text style={styles.text}>
            Avanza el vídeo hasta el momento de la jugada de referencia y pulsa «Sincronizar aquí». Vídeo en: {formatVideoTime(currentTime)}
          </Text>
          <Field label="Jugada de referencia">
            <ChipGroup
              options={events
                .filter((e) => e.type === 'period_start' || e.type === 'jump_ball' || eventPoints(e) > 0)
                .slice(0, 6)
                .map((e) => ({
                  value: e.id,
                  label: e.type === 'period_start' ? `Inicio ${periodLabel(e.period, match.periods)}` : `${periodLabel(e.period, match.periods)} ${formatClock(e.clock_ms)} ${eventLabel(e)}`,
                }))}
              value={refId}
              onChange={setRefId}
            />
          </Field>
          <PrimaryButton label="Sincronizar aquí" onPress={syncHere} disabled={!refEvent} />
          {synced && (
            <View style={styles.row}>
              <Text style={styles.text}>Ajuste fino:</Text>
              <SmallButton label="−1 s" onPress={() => nudge(-1)} />
              <SmallButton label="+1 s" onPress={() => nudge(1)} />
            </View>
          )}
        </View>
      )}

      {/* --- Jugadas --- */}
      {synced && canSeek && (
        <>
          <ChipGroup options={FILTERS} value={filter} onChange={(v) => v && setFilter(v)} />
          <View style={styles.list}>
            {playable.map((e) => {
              const t = videoSecondsFor(e.wall_time, offset!);
              return (
                <Pressable key={e.id} onPress={() => seek(t)} style={({ pressed }) => [styles.eventRow, pressed && { opacity: 0.7 }]}>
                  <Text style={styles.time}>{formatVideoTime(t)}</Text>
                  <Text style={styles.period}>
                    {periodLabel(e.period, match.periods)} {formatClock(e.clock_ms)}
                  </Text>
                  <View style={styles.flex}>
                    <Text style={styles.eventText}>{eventLabel(e)}</Text>
                    <Text style={styles.who}>{who(e)}</Text>
                  </View>
                  <Text style={styles.play}>▶</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = createStyles({
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  player: {
    alignSelf: 'center',
    backgroundColor: '#000',
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  sync: {
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
  },
  title: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  text: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  list: {
    gap: SPACING.xs,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  time: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
    width: 52,
    fontVariant: ['tabular-nums'],
  },
  period: {
    color: COLORS.textMuted,
    fontSize: 12,
    width: 64,
  },
  flex: {
    flex: 1,
  },
  eventText: {
    color: COLORS.text,
    fontSize: 14,
  },
  who: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  play: {
    color: COLORS.primary,
    fontSize: 16,
  },
  thirdParty: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  thirdPartyLink: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});
