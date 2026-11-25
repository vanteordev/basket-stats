import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import ConfirmDeleteModal from '@/components/ConfirmDeleteModal';
import Screen from '@/components/Screen';
import { Row, Section } from '@/components/SettingsList';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { useLock } from '@/context/Lock';
import { deleteAllData } from '@/db/teams';
import { deleteAllImages, openAppSettings } from '@/lib/images';
import { disableLock } from '@/lib/lock/store';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

const DELETE_ALL_WORD = 'BORRAR';

/**
 * Pantalla 10 — Privacidad: explicación de que todo es local, datos de menores, permisos,
 * política de privacidad, condiciones de uso y borrar todos los datos.
 */
export default function Privacidad() {
  const db = useSQLiteContext();
  const { clear } = useCurrentTeam();
  const { reload } = useLock();
  const [confirmVisible, setConfirmVisible] = useState(false);

  const deleteEverything = async () => {
    await deleteAllData(db);
    deleteAllImages();
    // El PIN también se borra (es parte de los datos de la app)
    await disableLock(db);
    await reload();
    setConfirmVisible(false);
    // Vuelta al primer uso, sin poder volver atrás. Primero se navega y después se olvida el
    // equipo actual (si no, la barra de pestañas redirigiría por su cuenta a "Elegir equipo").
    if (router.canDismiss()) router.dismissAll();
    router.replace('/empezar');
    clear();
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <Ionicons name="shield-checkmark" size={56} color={COLORS.primary} />
        <Text style={styles.title}>Tus datos se quedan en tu móvil</Text>
        <Text style={styles.text}>
          La app no tiene servidores ni cuentas. Equipos, jugadores, fotos y partidos se guardan solo
          en este dispositivo. Nadie más (tampoco nosotros) puede verlos.
        </Text>
      </View>

      <Section title="Datos de menores">
        <View style={styles.box}>
          <Text style={styles.boxText}>
            Si entrenas a menores, guarda solo los datos que necesites y pide permiso a las familias
            antes de hacerles fotos. Puedes activar el bloqueo con PIN para proteger sus fichas.
          </Text>
        </View>
        <Row icon="lock-closed-outline" label="Bloqueo con PIN / Face ID" onPress={() => router.push('/bloqueo')} />
      </Section>

      <Section title="Permisos que usa la app" footer="La galería no necesita permiso: eliges la foto en el selector del propio móvil.">
        <Row icon="camera-outline" label="Cámara" description="Para hacer la foto del escudo y de los jugadores" />
        <Row icon="settings-outline" label="Cambiar permisos en los ajustes del móvil" onPress={openAppSettings} />
      </Section>

      <Section title="Documentos">
        <Row icon="document-text-outline" label="Política de privacidad" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacidad' } })} />
        <Row icon="reader-outline" label="Condiciones de uso" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'condiciones' } })} />
      </Section>

      <Section title="Zona peligrosa" footer="Borra todos los equipos, jugadores, partidos y fotos de este móvil. No se puede deshacer.">
        <Row icon="trash-outline" label="Borrar todos los datos" danger onPress={() => setConfirmVisible(true)} />
      </Section>

      <ConfirmDeleteModal
        visible={confirmVisible}
        confirmText={DELETE_ALL_WORD}
        title="¿Borrar TODOS los datos?"
        message="Se borrarán todos los equipos, temporadas, jugadores, partidos, estadísticas y fotos de este móvil. Si quieres conservarlos, haz antes una copia de seguridad."
        confirmLabel="Borrar todo"
        onCancel={() => setConfirmVisible(false)}
        onConfirm={deleteEverything}
      />
    </Screen>
  );
}

const styles = createStyles({
  hero: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  text: {
    color: COLORS.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  box: {
    padding: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    borderRadius: RADIUS.md,
  },
  boxText: {
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 22,
  },
});
