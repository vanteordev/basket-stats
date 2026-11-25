import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import SmallButton from '@/components/SmallButton';
import { getBackupStatus } from '@/db/backup';
import { setSetting } from '@/db/teams';
import { backupReminderDays, snoozeUntil } from '@/lib/backup/format';
import { COLORS, RADIUS, SPACING } from '@/theme';

/**
 * Aviso en Inicio: "Hace X días que no haces copia de seguridad" (capa 3 de PROYECTO.md §5).
 * Se puede apagar en Ajustes → Copia de seguridad; "Ahora no" lo pospone 3 días.
 */
export default function BackupReminder() {
  const db = useSQLiteContext();
  const [state, setState] = useState<{ days: number; never: boolean } | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getBackupStatus(db).then((s) => {
        if (!active) return;
        const days = backupReminderDays({ ...s, now: Date.now() });
        setState(days == null ? null : { days, never: !s.lastBackupAt });
      });
      return () => {
        active = false;
      };
    }, [db]),
  );

  if (!state) return null;

  const snooze = async () => {
    await setSetting(db, 'backup_snooze_until', snoozeUntil(Date.now()));
    setState(null);
  };

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <Ionicons name="cloud-upload-outline" size={24} color={COLORS.primary} />
        <Text style={styles.text}>
          {state.never
            ? `Llevas ${state.days} días sin hacer ninguna copia de seguridad.`
            : `Hace ${state.days} días que no haces copia de seguridad.`}{' '}
          Si pierdes o cambias de móvil, la necesitarás.
        </Text>
      </View>
      <View style={styles.actions}>
        <SmallButton label="Ahora no" onPress={snooze} />
        <SmallButton label="Hacer copia" onPress={() => router.push('/copia-seguridad')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'flex-start',
  },
  text: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.sm,
  },
});
