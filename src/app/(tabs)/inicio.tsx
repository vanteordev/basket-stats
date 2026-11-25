import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import BackupReminder from '@/components/BackupReminder';
import MatchCard from '@/components/MatchCard';
import PrimaryButton from '@/components/PrimaryButton';
import type { IconName } from '@/components/SettingsList';
import TabScreen from '@/components/TabScreen';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { getLastPlayedMatch, getNextMatch, type Match } from '@/db/matches';
import { listRoster } from '@/db/players';
import { goToNewMatch } from '@/lib/subscription';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/**
 * Pestaña Inicio del equipo elegido.
 * - Botón grande "Nuevo partido" (lo más usado).
 * - Aviso si hace 15 días o más que no se hace copia de seguridad.
 * - Próximo partido (pendiente) y último partido jugado.
 * - Accesos rápidos al resto de secciones.
 */
export default function Inicio() {
  const db = useSQLiteContext();
  const { season } = useCurrentTeam();
  const [next, setNext] = useState<Match | null>(null);
  const [last, setLast] = useState<Match | null>(null);
  const [players, setPlayers] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!season) return;
      let active = true;
      Promise.all([getNextMatch(db, season.id), getLastPlayedMatch(db, season.id), listRoster(db, season.id)]).then(
        ([n, l, r]) => {
          if (!active) return;
          setNext(n);
          setLast(l);
          setPlayers(r.length);
        },
      );
      return () => {
        active = false;
      };
    }, [db, season]),
  );

  return (
    <TabScreen>
      <View style={styles.content}>
        <PrimaryButton label="Nuevo partido" icon="add" onPress={() => goToNewMatch(db)} />

        <BackupReminder />

        {players === 0 && (
          <Pressable
            onPress={() => router.push('/jugador/nuevo')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.tip, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="person-add-outline" size={22} color={COLORS.primary} />
            <Text style={styles.tipText}>Aún no tienes jugadores. Añade tu plantilla para poder convocar.</Text>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>
        )}

        {next && (
          <View style={styles.block}>
            <Text style={styles.sectionTitle}>{next.status === 'en_juego' ? 'Partido en juego' : 'Próximo partido'}</Text>
            <MatchCard
              match={next}
              onPress={() =>
                next.status === 'en_juego'
                  ? router.push({ pathname: '/partido/directo/[id]', params: { id: next.id } })
                  : router.push({ pathname: '/partido/preparar', params: { id: next.id } })
              }
            />
          </View>
        )}

        <View style={styles.block}>
          <Text style={styles.sectionTitle}>Último partido</Text>
          {last ? (
            <MatchCard match={last} onPress={() => router.push({ pathname: '/partido/[id]', params: { id: last.id } })} />
          ) : (
            <View style={styles.card}>
              <Text style={styles.cardEmpty}>Todavía no hay partidos jugados.</Text>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>Accesos rápidos</Text>
        <View style={styles.grid}>
          <QuickLink icon="people" label="Plantilla" href="/plantilla" />
          <QuickLink icon="basketball" label="Partidos" href="/partidos" />
          <QuickLink icon="stats-chart" label="Estadísticas" href="/estadisticas" />
          <QuickLink icon="barbell" label="Entrenamientos" href="/entrenamientos" />
          <QuickLink icon="settings" label="Ajustes" href="/ajustes" />
        </View>
      </View>
    </TabScreen>
  );
}

function QuickLink({ icon, label, href }: { icon: IconName; label: string; href: Href }) {
  return (
    <Pressable
      onPress={() => router.navigate(href)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.quick, pressed && { backgroundColor: COLORS.surfacePressed }]}
    >
      <Ionicons name={icon} size={28} color={COLORS.primary} />
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = createStyles({
  content: {
    gap: SPACING.lg,
  },
  block: {
    gap: SPACING.sm,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  tipText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardEmpty: {
    color: COLORS.text,
    fontSize: 16,
  },
  sectionTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  quick: {
    // 2 por fila con el hueco entre ellas
    width: '47.5%',
    flexGrow: 1,
    minHeight: 96,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  quickLabel: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
