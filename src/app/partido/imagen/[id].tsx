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
import { useCurrentTeam } from '@/context/CurrentTeam';
import { getMatchSquad, matchTypeLabel } from '@/db/matches';
import { loadMatchStats, type LoadedMatch } from '@/db/stats';
import { formatMatchDate } from '@/lib/dates';
import { readableTextColor } from '@/lib/colors';
import { resultCard } from '@/lib/stats/resultCard';
import { playerShortName } from '@/lib/text';
import { COLORS, createStyles, SPACING } from '@/theme';
import { withLockPaused } from '@/lib/lock/pause';

/**
 * Funcionalidad 9 — Imagen del resultado para redes sociales o WhatsApp: tarjeta cuadrada con
 * el escudo, el marcador, los parciales y los máximos anotadores, en el color del equipo.
 * Se captura como PNG y se comparte con el menú del móvil.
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
  const [darkStyle, setDarkStyle] = useState(false);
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
  const size = Math.min(width - SPACING.lg * 2, 520);
  const bg = darkStyle ? '#0F1B2D' : team.color;
  const fg = darkStyle ? '#FFFFFF' : readableTextColor(team.color);
  const k = size / 360; // escala de los textos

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
        <View ref={cardRef} collapsable={false} style={[styles.card, { width: size, height: size, backgroundColor: bg, padding: 20 * k }]}>
          <Text style={[styles.meta, { color: fg, fontSize: 12 * k }]}>
            {formatMatchDate(match.date)} · {matchTypeLabel(match.match_type)}
          </Text>
          <Text style={[styles.headline, { color: fg, fontSize: 26 * k }]}>{card.headline}</Text>
          <View style={styles.row}>
            <View style={styles.teamCol}>
              <TeamBadge size={64 * k} logoUri={team.logo_path} color={darkStyle ? team.color : fg} initials={teamInitials(team.name)} />
              <Text style={[styles.teamName, { color: fg, fontSize: 13 * k }]} numberOfLines={2}>
                {team.name}
              </Text>
            </View>
            <Text style={[styles.score, { color: fg, fontSize: 54 * k }]}>
              {card.usScore}-{card.themScore}
            </Text>
            <View style={styles.teamCol}>
              <View style={[styles.oppBadge, { width: 64 * k, height: 64 * k, borderRadius: 32 * k, borderColor: fg }]}>
                <Text style={{ color: fg, fontSize: 18 * k, fontWeight: '900' }}>{teamInitials(match.opponent)}</Text>
              </View>
              <Text style={[styles.teamName, { color: fg, fontSize: 13 * k }]} numberOfLines={2}>
                {match.opponent}
              </Text>
            </View>
          </View>
          {showPeriods && card.periodLine !== '' && <Text style={[styles.periods, { color: fg, fontSize: 11 * k }]}>{card.periodLine}</Text>}
          {showScorers && card.topScorers.length > 0 && (
            <View style={styles.scorers}>
              <Text style={[styles.scorersTitle, { color: fg, fontSize: 11 * k }]}>MÁXIMOS ANOTADORES</Text>
              {card.topScorers.map((s) => (
                <Text key={s.name} style={{ color: fg, fontSize: 13 * k, fontWeight: '700' }}>
                  {s.name} · {s.pts} pts
                </Text>
              ))}
            </View>
          )}
          <Text style={[styles.brand, { color: fg, fontSize: 9 * k }]}>{match.is_home ? 'En casa' : 'Fuera'} · Basket Stats</Text>
        </View>
      </View>

      <Section title="Opciones">
        <SwitchRow label="Máximos anotadores" value={showScorers} onValueChange={setShowScorers} />
        <SwitchRow label="Parciales por cuarto" value={showPeriods} onValueChange={setShowPeriods} />
        <SwitchRow label="Fondo oscuro" description="Si no, se usa el color del equipo" value={darkStyle} onValueChange={setDarkStyle} />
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
  scorers: {
    alignItems: 'center',
    gap: 2,
  },
  scorersTitle: {
    fontWeight: '800',
    letterSpacing: 1,
    opacity: 0.8,
  },
  brand: {
    opacity: 0.7,
  },
});
