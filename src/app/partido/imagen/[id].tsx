import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Text, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { SwitchRow, Section } from '@/components/SettingsList';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { ChipGroup, Field } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { getMatchSquad, matchTypeLabel } from '@/db/matches';
import { loadMatchStats, type LoadedMatch } from '@/db/stats';
import { formatMatchDate } from '@/lib/dates';
import { readableTextColor } from '@/lib/colors';
import { cardPalette, cardStyleOptions, defaultCardStyle, resultCard, standouts, type CardStyle } from '@/lib/stats/resultCard';
import { playerShortName } from '@/lib/text';
import { COLORS, createStyles, SPACING } from '@/theme';
import { withLockPaused } from '@/lib/lock/pause';

/**
 * Funcionalidad 9 — Imagen del resultado para redes sociales o WhatsApp: tarjeta cuadrada con
 * el escudo, el marcador, los parciales, el jugador destacado por valoración de cada equipo y los
 * máximos anotadores. En una victoria o empate, en el color del equipo (u oscuro); en una
 * derrota, siempre en grises neutros, sin rojo. Se captura como PNG y se comparte.
 */
export default function ImagenResultado() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team } = useCurrentTeam();
  const { width } = useWindowDimensions();
  const cardRef = useRef<React.ComponentRef<typeof View>>(null);
  const [data, setData] = useState<LoadedMatch | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [showScorers, setShowScorers] = useState(true);
  const [showPeriods, setShowPeriods] = useState(true);
  const [showStandouts, setShowStandouts] = useState(true);
  const [style, setStyle] = useState<CardStyle | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([loadMatchStats(db, id), getMatchSquad(db, id)]).then(([d, sq]) => {
      setData(d);
      setNames(Object.fromEntries(sq.map((p) => [p.player_id, `${playerShortName(p)} (#${p.number})`])));
    });
  }, [db, id]);

  if (!data || !team) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const { match, stats } = data;
  const card = resultCard(stats, match.periods, names);
  const best = standouts(stats, names, match.opponent_mode);
  const styleOptions = cardStyleOptions(card.outcome);
  const currentStyle = style && styleOptions.some((o) => o.value === style) ? style : defaultCardStyle(card.outcome);
  const palette = cardPalette(currentStyle, card.outcome, team.color, readableTextColor(team.color));
  const fg = palette.fg;
  const size = Math.min(width - SPACING.lg * 2, 520);
  const k = size / 360; // escala de los textos
  const hasStandouts = showStandouts && (best.us || best.them);

  const share = async () => {
    setSharing(true);
    try {
      const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile' });
      if (await Sharing.isAvailableAsync()) {
        await withLockPaused(() => Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Compartir resultado' }));
      }
    } catch (e) {
      console.error('[Imagen] Error al compartir', e);
      Alert.alert('No se ha podido crear la imagen', 'Inténtalo de nuevo.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <Screen footer={<PrimaryButton label="Compartir imagen" icon="share-outline" onPress={share} loading={sharing} />}>
      <View style={styles.center}>
        {/* collapsable={false}: necesario en Android para poder capturar la vista */}
        <View
          ref={cardRef}
          collapsable={false}
          testID="result-card"
          style={[styles.card, { width: size, height: size, backgroundColor: palette.bg, padding: 18 * k }]}
        >
          <Text style={[styles.meta, { color: fg, fontSize: 12 * k }]}>
            {formatMatchDate(match.date)} · {matchTypeLabel(match.match_type)}
          </Text>
          <Text style={[styles.headline, { color: fg, fontSize: 26 * k }]}>{card.headline}</Text>
          <View style={styles.row}>
            <View style={styles.teamCol}>
              <TeamBadge size={60 * k} logoUri={team.logo_path} color={palette.badge} initials={teamInitials(team.name)} />
              <Text style={[styles.teamName, { color: fg, fontSize: 13 * k }]} numberOfLines={2}>
                {team.name}
              </Text>
            </View>
            <Text style={[styles.score, { color: fg, fontSize: 52 * k }]}>
              {card.usScore}-{card.themScore}
            </Text>
            <View style={styles.teamCol}>
              <View style={[styles.oppBadge, { width: 60 * k, height: 60 * k, borderRadius: 30 * k, borderColor: fg }]}>
                <Text style={{ color: fg, fontSize: 18 * k, fontWeight: '900' }}>{teamInitials(match.opponent)}</Text>
              </View>
              <Text style={[styles.teamName, { color: fg, fontSize: 13 * k }]} numberOfLines={2}>
                {match.opponent}
              </Text>
            </View>
          </View>
          {showPeriods && card.periodLine !== '' && <Text style={[styles.periods, { color: fg, fontSize: 11 * k }]}>{card.periodLine}</Text>}
          {hasStandouts && (
            <View style={styles.block}>
              <Text style={[styles.blockTitle, { color: fg, fontSize: 10 * k }]}>JUGADOR DESTACADO (VALORACIÓN)</Text>
              <View style={styles.standouts}>
                {best.us && (
                  <View style={styles.standout}>
                    <Text style={{ color: fg, fontSize: 13 * k, fontWeight: '800' }} numberOfLines={1}>
                      {best.us.name}
                    </Text>
                    <Text style={{ color: fg, fontSize: 11 * k, opacity: 0.85 }}>
                      {best.us.val} val. · {best.us.pts} pts
                    </Text>
                  </View>
                )}
                {best.them && (
                  <View style={styles.standout}>
                    <Text style={{ color: fg, fontSize: 13 * k, fontWeight: '800' }} numberOfLines={1}>
                      {match.opponent} {best.them.name}
                    </Text>
                    <Text style={{ color: fg, fontSize: 11 * k, opacity: 0.85 }}>
                      {best.them.val} val. · {best.them.pts} pts
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}
          {showScorers && card.topScorers.length > 0 && (
            <View style={styles.block}>
              <Text style={[styles.blockTitle, { color: fg, fontSize: 10 * k }]}>MÁXIMOS ANOTADORES</Text>
              <Text style={{ color: fg, fontSize: 12 * k, fontWeight: '700', textAlign: 'center' }}>
                {card.topScorers.map((s) => `${s.name} ${s.pts}`).join(' · ')}
              </Text>
            </View>
          )}
          <Text style={[styles.brand, { color: fg, fontSize: 9 * k }]}>{match.is_home ? 'En casa' : 'Fuera'} · Basket Stats</Text>
        </View>
      </View>

      <Field label="Estilo" hint={card.outcome === 'derrota' ? 'En las derrotas, la imagen va en grises neutros' : undefined}>
        <ChipGroup options={styleOptions} value={currentStyle} onChange={(v) => v && setStyle(v)} />
      </Field>
      <Section title="Qué mostrar">
        <SwitchRow
          label="Jugador destacado"
          description={match.opponent_mode === 'jugadores' ? 'El de más valoración de cada equipo' : 'El de más valoración (del rival no hay datos por jugador)'}
          value={showStandouts}
          onValueChange={setShowStandouts}
        />
        <SwitchRow label="Máximos anotadores" value={showScorers} onValueChange={setShowScorers} />
        <SwitchRow label="Parciales por cuarto" value={showPeriods} onValueChange={setShowPeriods} />
      </Section>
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
  center: {
    alignItems: 'center',
  },
  card: {
    borderRadius: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
  },
  meta: {
    fontWeight: '600',
    opacity: 0.85,
  },
  headline: {
    fontWeight: '900',
    letterSpacing: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  teamCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  teamName: {
    fontWeight: '800',
    textAlign: 'center',
  },
  score: {
    fontWeight: '900',
  },
  oppBadge: {
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periods: {
    fontWeight: '600',
    opacity: 0.9,
    textAlign: 'center',
  },
  block: {
    alignItems: 'center',
    gap: 2,
    width: '100%',
  },
  blockTitle: {
    fontWeight: '800',
    letterSpacing: 1,
    opacity: 0.8,
  },
  standouts: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    width: '100%',
  },
  standout: {
    alignItems: 'center',
    flexShrink: 1,
  },
  brand: {
    opacity: 0.7,
  },
});
