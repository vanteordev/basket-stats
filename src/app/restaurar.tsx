import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { Row, Section } from '@/components/SettingsList';
import { countTeams } from '@/db/teams';
import { soon } from '@/lib/soon';
import { COLORS, SPACING } from '@/theme';

/**
 * Pantalla 8 — Restaurar una copia de seguridad.
 * Se llega desde el primer uso ("¿Cómo quieres empezar?") y desde Ajustes → Copia de seguridad.
 * PENDIENTE: elegir el archivo (expo-document-picker) e importarlo.
 */
export default function Restaurar() {
  const db = useSQLiteContext();
  const [teams, setTeams] = useState(0);

  useEffect(() => {
    countTeams(db).then(setTeams);
  }, [db]);

  return (
    <Screen
      footer={
        <PrimaryButton
          label="📂  Elegir archivo de copia"
          onPress={soon('Restaurar copia', 'La restauración de copias estará disponible en una próxima versión.')}
        />
      }
    >
      <View style={styles.hero}>
        <Ionicons name="cloud-download-outline" size={64} color={COLORS.primary} />
        <Text style={styles.title}>Recupera tus datos</Text>
        <Text style={styles.text}>
          Si hiciste una copia de seguridad en tu móvil anterior, aquí puedes recuperar todos tus
          equipos, jugadores, partidos y fotos.
        </Text>
      </View>

      {teams > 0 && (
        <Notice variant="danger">
          Ya tienes {teams} {teams === 1 ? 'equipo' : 'equipos'} en este móvil. Al restaurar una copia
          se sustituirán por los datos de la copia. Si quieres conservarlos, haz antes una copia.
        </Notice>
      )}

      <Section title="¿Dónde está mi copia?">
        <Row icon="logo-google" label="Google Drive" description="Si la guardaste en Drive, ábrelo desde el selector de archivos" />
        <Row icon="cloud-outline" label="iCloud Drive" description="En el iPhone/iPad aparece como «iCloud Drive» en Archivos" />
        <Row icon="mail-outline" label="Correo o WhatsApp" description="Descarga primero el archivo adjunto al móvil" />
      </Section>

      <Text style={styles.hint}>
        El archivo de copia termina en «.basketstats». Si no lo encuentras, busca en la carpeta
        Descargas.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  hint: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
});
