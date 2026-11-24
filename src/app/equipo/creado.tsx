import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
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

  const goHome = () => {
    // Vaciar la pila (bienvenida/empezar) para que "atrás" no vuelva al primer uso
    if (router.canDismiss()) router.dismissAll();
    router.replace('/inicio');
  };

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
            onPress={() =>
              router.push({ pathname: '/proximamente', params: { titulo: 'Añadir jugadores' } })
            }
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
