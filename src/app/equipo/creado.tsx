import { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import PrimaryButton from '@/components/PrimaryButton';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { getTeam, type Team } from '@/db/teams';
import { COLORS, MAX_CONTENT_WIDTH, SPACING } from '@/theme';

/**
 * Confirmación tras crear un equipo: ofrece añadir jugadores ya o dejarlo para más tarde.
 */
export default function EquipoCreado() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [team, setTeam] = useState<Team | null>(null);

  useEffect(() => {
    if (id) getTeam(db, id).then(setTeam);
  }, [db, id]);

  /**
   * Ir al inicio del equipo dejando la pila limpia: [elegir equipo] → [inicio].
   * Así "atrás" desde inicio lleva a la elección de equipo y nunca al primer uso.
   */
  const goHome = useCallback(() => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/equipos');
    router.push('/inicio');
  }, []);

  /**
   * Añadir jugadores: deja la pila como en "Más tarde" ([elegir equipo] → [inicio]) y abre el
   * alta encima. Al terminar, "atrás" lleva al inicio del equipo nuevo, no a esta confirmación.
   */
  const addPlayers = useCallback(() => {
    goHome();
    router.push('/jugador/nuevo');
  }, [goHome]);

  // Android: el botón físico "atrás" hace lo mismo que "Más tarde" (el equipo ya está guardado)
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goHome();
        return true;
      });
      return () => sub.remove();
    }, [goHome]),
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <TeamBadge
          size={140}
          logoUri={team?.logo_path}
          color={team?.color}
          initials={team ? teamInitials(team.name) : null}
        />
        <Text style={styles.title}>¡Equipo creado!</Text>
        {team && <Text style={styles.teamName}>{team.name}</Text>}
        <Text style={styles.text}>¿Quieres añadir ya a tus jugadores? También puedes hacerlo más tarde.</Text>

        <View style={styles.buttons}>
          <PrimaryButton
            label="Añadir jugadores"
            onPress={addPlayers}
          />
          <PrimaryButton label="Más tarde" variant="secondary" onPress={goHome} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  content: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    alignItems: 'center',
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    marginTop: SPACING.md,
  },
  teamName: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  text: {
    color: COLORS.textMuted,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
  buttons: {
    width: '100%',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
});
