import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import ConfirmDeleteModal from '@/components/ConfirmDeleteModal';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { Row, Section } from '@/components/SettingsList';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { countTeams } from '@/db/teams';
import { pickBackupFile, restoreBackup } from '@/lib/backup/files';
import { PARSE_ERROR_TEXT, type BackupFile } from '@/lib/backup/format';
import { formatDisplayDate, toIsoDate } from '@/lib/dates';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

const CONFIRM_WORD = 'RESTAURAR';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Pantalla 8 — Restaurar una copia de seguridad.
 * Se llega desde el primer uso ("¿Cómo quieres empezar?") y desde Ajustes → Copia de seguridad.
 * 1. Elegir el archivo (selector de archivos del móvil) → se comprueba que es una copia válida.
 * 2. Se enseña qué contiene (fecha, equipos, jugadores, partidos).
 * 3. Restaurar: si ya hay datos, hay que escribir RESTAURAR (se sustituyen todos).
 */
export default function Restaurar() {
  const db = useSQLiteContext();
  const { clear } = useCurrentTeam();
  const [teams, setTeams] = useState(0);
  const [backup, setBackup] = useState<BackupFile | null>(null);
  const [picking, setPicking] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  useEffect(() => {
    countTeams(db).then(setTeams);
  }, [db]);

  const pick = async () => {
    setPicking(true);
    try {
      const r = await pickBackupFile();
      if ('status' in r) return; // cancelado
      if (!r.ok) {
        const t = PARSE_ERROR_TEXT[r.reason];
        Alert.alert(t.title, t.message);
        return;
      }
      setBackup(r.backup);
    } finally {
      setPicking(false);
    }
  };

  const restore = async () => {
    if (!backup) return;
    setRestoring(true);
    try {
      await restoreBackup(db, backup);
    } catch {
      setRestoring(false);
      setConfirmVisible(false);
      Alert.alert('No se ha podido restaurar', 'Tus datos no se han tocado. Prueba otra vez o con otra copia.');
      return;
    }
    setConfirmVisible(false);
    // Volver a empezar la app con los datos nuevos (la carga lleva a elegir equipo)
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
    clear();
    Alert.alert('Copia restaurada', 'Ya tienes en este móvil todos los datos de la copia.');
  };

  const onRestorePress = () => (teams > 0 ? setConfirmVisible(true) : restore());

  const s = backup?.summary;

  return (
    <Screen
      footer={
        backup ? (
          <PrimaryButton label="Restaurar estos datos" onPress={onRestorePress} loading={restoring} />
        ) : (
          <PrimaryButton label="Elegir archivo de copia" icon="folder-open-outline" onPress={pick} loading={picking} />
        )
      }
    >
      {!backup && (
        <View style={styles.hero}>
          <Ionicons name="cloud-download-outline" size={64} color={COLORS.primary} />
          <Text style={styles.title}>Recupera tus datos</Text>
          <Text style={styles.text}>
            Si hiciste una copia de seguridad en tu móvil anterior, aquí puedes recuperar todos tus equipos, jugadores, partidos y
            fotos.
          </Text>
        </View>
      )}

      {backup && s && (
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Copia del {formatDisplayDate(toIsoDate(new Date(backup.createdAt)))}</Text>
          <Text style={styles.cardTeams}>{s.teamNames.join(', ') || 'Sin equipos'}</Text>
          <Text style={styles.cardText}>
            {[
              plural(s.teams, 'equipo', 'equipos'),
              plural(s.players, 'jugador', 'jugadores'),
              plural(s.matches, 'partido', 'partidos'),
              plural(s.trainings, 'entrenamiento', 'entrenamientos'),
              plural(s.images, 'foto', 'fotos'),
            ].join(', ')}
          </Text>
          <PrimaryButton label="Elegir otro archivo" variant="secondary" onPress={pick} loading={picking} />
        </View>
      )}

      {teams > 0 && (
        <Notice variant="danger">
          Ya tienes {plural(teams, 'equipo', 'equipos')} en este móvil. Al restaurar la copia se sustituirán por los datos de la
          copia. Si quieres conservarlos, haz antes una copia de lo que tienes ahora.
        </Notice>
      )}

      {!backup && (
        <>
          <Section title="¿Dónde está mi copia?">
            <Row icon="logo-google" label="Google Drive" description="Si la guardaste en Drive, ábrelo desde el selector de archivos" />
            <Row icon="cloud-outline" label="iCloud Drive" description="En el iPhone/iPad aparece como «iCloud Drive» en Archivos" />
            <Row icon="mail-outline" label="Correo o WhatsApp" description="Descarga primero el archivo adjunto al móvil" />
          </Section>

          <Text style={styles.hint}>
            El archivo de copia termina en «.basketstats». Si no lo encuentras, busca en la carpeta Descargas.
          </Text>
        </>
      )}

      <ConfirmDeleteModal
        visible={confirmVisible}
        confirmText={CONFIRM_WORD}
        title="¿Sustituir tus datos?"
        message={`Se borrarán los ${plural(teams, 'equipo', 'equipos')} que hay ahora en este móvil y se pondrán los de la copia. No se puede deshacer.`}
        confirmLabel="Restaurar"
        onCancel={() => setConfirmVisible(false)}
        onConfirm={restore}
      />
    </Screen>
  );
}

const styles = createStyles({
  hero: {
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  text: {
    color: COLORS.textMuted,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
  card: {
    gap: SPACING.sm,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  cardTeams: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  cardText: {
    color: COLORS.textMuted,
    fontSize: 15,
    lineHeight: 21,
  },
  hint: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
});
