import { useCallback, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { Row, Section, SwitchRow } from '@/components/SettingsList';
import { getSetting, setSetting } from '@/db/teams';
import { shareBackup } from '@/lib/backup/files';
import { formatDisplayDate, toIsoDate } from '@/lib/dates';
import { COLORS, RADIUS, SPACING } from '@/theme';

/** Pasos de la guía de la copia manual */
const GUIDE = [
  'Pulsa «Crear copia ahora». La app prepara un único archivo con todos tus equipos, jugadores, partidos, entrenamientos y fotos.',
  'Se abrirá el menú Compartir del móvil. Elige dónde guardarlo: Google Drive, iCloud Drive («Guardar en Archivos»), tu correo o WhatsApp a ti mismo.',
  'Para recuperarlo en otro móvil, instala la app, elige «Restaurar una copia de seguridad» y busca ese archivo (termina en «.basketstats»).',
];

/** Cómo comprobar la copia automática del sistema */
const AUTO_GUIDE =
  Platform.OS === 'ios'
    ? [
        'Abre la app Ajustes del iPhone o iPad.',
        'Toca tu nombre (arriba del todo) → iCloud → «Copia en iCloud».',
        'Comprueba que «Copia de este iPhone» está activado. La copia se hace sola con el móvil cargando y con wifi.',
      ]
    : [
        'Abre los Ajustes del móvil.',
        'Busca «Copia de seguridad» (suele estar en Google → Copia de seguridad, o en Sistema → Copia de seguridad; depende de la marca).',
        'Comprueba que «Copia de seguridad de Google One» (o «de Google») está activada. Se hace sola con el móvil cargando y con wifi.',
      ];

/**
 * Pantalla 7 — Copia de seguridad (3 capas, PROYECTO.md §5):
 *  1. Automática del sistema (iCloud / Google): los datos y las fotos de la app entran en ella.
 *  2. Manual a archivo: crear (lib/backup/files.ts) y restaurar (pantalla restaurar).
 *  3. Recordatorio a los 15 días (aviso en Inicio, components/BackupReminder.tsx).
 */
export default function CopiaSeguridad() {
  const db = useSQLiteContext();
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [reminder, setReminder] = useState(true);
  const [showGuide, setShowGuide] = useState(false);
  const [showAuto, setShowAuto] = useState(false);
  const [working, setWorking] = useState(false);

  const load = useCallback(() => {
    getSetting(db, 'last_backup_at').then(setLastBackup);
    // Por defecto el recordatorio está activado (solo se guarda si el usuario lo apaga)
    getSetting(db, 'backup_reminder').then((v) => setReminder(v !== '0'));
  }, [db]);
  useFocusEffect(load);

  const toggleReminder = (v: boolean) => {
    setReminder(v);
    setSetting(db, 'backup_reminder', v ? '1' : '0');
  };

  const create = async () => {
    setWorking(true);
    try {
      await shareBackup(db);
      load();
    } catch (e) {
      Alert.alert('No se ha podido crear la copia', e instanceof Error ? e.message : 'Inténtalo de nuevo.');
    } finally {
      setWorking(false);
    }
  };

  const systemName = Platform.OS === 'ios' ? 'iCloud' : 'Google';

  return (
    <Screen>
      <View style={styles.status}>
        <Text style={styles.statusLabel}>Última copia manual</Text>
        <Text style={styles.statusValue}>{lastBackup ? formatDisplayDate(toIsoDate(new Date(lastBackup))) : 'Nunca'}</Text>
      </View>

      <PrimaryButton label="☁️  Crear copia ahora" onPress={create} loading={working} />

      <Section
        title="Copia manual (recomendada)"
        footer="Un único archivo con todo. Guárdalo fuera del móvil para no perder nada si lo cambias o lo pierdes."
      >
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
          description="Aviso en Inicio si pasan 15 días sin copia"
          value={reminder}
          onValueChange={toggleReminder}
        />
      </Section>

      <Section
        title={`Copia automática de ${systemName}`}
        footer={
          Platform.OS === 'ios'
            ? 'Si tienes activada la copia de iCloud del iPhone/iPad, los datos y fotos de la app se incluyen en ella. El PIN de bloqueo no.'
            : 'Si tienes activada la copia de seguridad de Google, los datos y fotos de la app se incluyen en ella (límite de 25 MB; por eso las fotos se guardan comprimidas). El PIN de bloqueo no.'
        }
      >
        <Row
          icon="phone-portrait-outline"
          label="Cómo comprobar que está activada"
          onPress={() => setShowAuto((v) => !v)}
        />
      </Section>
      {showAuto && <Steps steps={AUTO_GUIDE} />}

      <PrimaryButton
        label={showGuide ? 'Ocultar la guía' : '📖 Cómo se hace, paso a paso'}
        variant="secondary"
        onPress={() => setShowGuide((v) => !v)}
      />
      {showGuide && (
        <>
          <Steps steps={GUIDE} />
          <Notice variant="soon">Las capturas de pantalla de cada paso se añadirán más adelante.</Notice>
        </>
      )}
    </Screen>
  );
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <View style={styles.guide}>
      {steps.map((text, i) => (
        <View key={i} style={styles.guideStep}>
          <Text style={styles.guideNumber}>{i + 1}</Text>
          <Text style={styles.guideText}>{text}</Text>
        </View>
      ))}
    </View>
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
