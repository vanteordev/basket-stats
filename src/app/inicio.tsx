import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { categoryLabel, getStartupTeam, type Team } from '@/db/teams';
import { COLORS, MAX_CONTENT_WIDTH, SPACING } from '@/theme';

/**
 * Pantalla 5 — Inicio. PROVISIONAL: de momento solo muestra el equipo abierto.
 * Se diseñará en detalle en el siguiente paso.
 */
export default function Inicio() {
  const db = useSQLiteContext();
  const [team, setTeam] = useState<Team | null>(null);

  useEffect(() => {
    getStartupTeam(db).then(setTeam);
  }, [db]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        {team && (
          <>
            <TeamBadge
              size={120}
              logoUri={team.logo_path}
              color={team.color}
              initials={teamInitials(team.name)}
            />
            <Text style={styles.teamName}>{team.name}</Text>
            <Text style={styles.meta}>{categoryLabel(team)}</Text>
          </>
        )}
        <Text style={styles.placeholder}>🚧 Pantalla de inicio en construcción</Text>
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
    gap: SPACING.sm,
  },
  teamName: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 16,
  },
  placeholder: {
    color: COLORS.textMuted,
    fontSize: 15,
    marginTop: SPACING.xl,
  },
});
