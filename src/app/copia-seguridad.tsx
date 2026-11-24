import { useCallback, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { Row, Section, SwitchRow } from '@/components/SettingsList';
import { getSetting, setSetting } from '@/db/teams';
import { soon } from '@/lib/soon';
import { COLORS, RADIUS, SPACING } from '@/theme';

/** Pasos de la guía (las capturas se añadirán cuando la copia funcione) */
const GUIDE = [
  'Pulsa «Crear copia ahora». La app prepara un único archivo con todos tus equipos, jugadores, partidos y fotos.',
  'Se abrirá el menú Compartir del móvil. Elige dónde guardarlo: Google Drive, iCloud Drive, tu correo o WhatsApp a ti mismo.',
  'Para recuperarlo en otro móvil, instala la app, elige «Restaurar una copia de seguridad» y busca ese archivo.',
];

/**
 * Pantalla 7 — Copia de seguridad (3 capas, PROYECTO.md §5):
 *  1. Automática del sistema (iCloud / Google) — informativa.
 *  2. Manual a archivo: crear / restaurar.
 *  3. Recordatorio cada 15 días.
 * PENDIENTE: generar e importar el archivo de copia.
 */
export default function CopiaSeguridad() {
  const db = useSQLiteContext();
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [reminder, setReminder] = useState(true);
  const [showGuide, setShowGuide] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getSetting(db, 'last_backup_at').then(setLastBackup);
      // Por defecto el recordatorio está activado (solo se guarda si el usuario lo apaga)
      getSetting(db, 'backup_reminder').then((v) => setReminder(v !== '0'));
    }, [db]),
  );

  const toggleReminder = (v: boolean) => {
    setReminder(v);
    setSetting(db, 'backup_reminder', v ? '1' : '0');
  };

  const systemName = Platform.OS === 'ios' ? 'iCloud' : 'Google';

  return (
    <Screen>
      <View style={styles.status}>
        <Text style={styles.statusLabel}>Última copia manual</Text>
        <Text style={styles.statusValue}>
          {lastBackup ? new Date(lastBackup).toLocaleDateString('es-ES') : 'Nunca'}
        </Text>
      </View>

      <Section
        title="Copia manual (recomendada)"
        footer="Un único archivo con todo. Guárdalo fuera del móvil para no perder nada si lo cambias o lo pierdes."
      >
        <Row
          icon="cloud-upload-outline"
          label="Crear copia ahora"
          description="Genera el archivo y elige dónde guardarlo"
          onPress={soon('Crear copia de seguridad')}
        />
        <Row
          icon="cloud-download-outline"
          label="Restaurar una copia"
          description="Recupera tus datos desde un archivo"
          onPress={() => router.push('/restaurar')}
        />
      </Section>

      <Section title="Recordatorio">
        <SwitchRow
          icon="notifications-outline"
          label="Avisarme si no hago copia"
          description="Te lo recordamos si pasan 15 días sin copia"
          value={reminder}
          onValueChange={toggleReminder}
        />
      </Section>

      <Section
        title={`Copia automática de ${systemName}`}
        footer={
          Platform.OS === 'ios'
            ? 'Si tienes activada la copia de iCloud del iPhone/iPad, los datos de la app se incluyen en ella.'
            : 'Si tienes activada la copia de seguridad de Google en el móvil, los datos de la app se incluyen en ella (límite de 25 MB; por eso las fotos se guardan comprimidas).'
        }
      >
        <Row icon="phone-portrait-outline" label="Cómo comprobar que está activada" onPress={soon('Guía de copia automática')} />
      </Section>

      <PrimaryButton
        label={showGuide ? 'Ocultar la guía' : '📖 Cómo se hace, paso a paso'}
        variant="secondary"
        onPress={() => setShowGuide((v) => !v)}
      />
      {showGuide && (
        <View style={styles.guide}>
          {GUIDE.map((text, i) => (
            <View key={i} style={styles.guideStep}>
              <Text style={styles.guideNumber}>{i + 1}</Text>
              <Text style={styles.guideText}>{text}</Text>
            </View>
          ))}
          <Notice variant="soon">Las capturas de pantalla de cada paso se añadirán más adelante.</Notice>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  statusLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  statusValue: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
  },
  guide: {
    gap: SPACING.md,
  },
  guideStep: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'flex-start',
  },
  guideNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    color: COLORS.primaryText,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 32,
    overflow: 'hidden',
  },
  guideText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 22,
  },
});
