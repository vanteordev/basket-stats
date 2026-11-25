import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import ConfirmDeleteModal from '@/components/ConfirmDeleteModal';
import SmallButton from '@/components/SmallButton';
import TeamForm, { type TeamFormValues } from '@/components/TeamForm';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { deleteTeam, getTeam, updateTeam, type Team } from '@/db/teams';
import { deleteImage, persistImage } from '@/lib/images';
import { COLORS, createStyles, SPACING } from '@/theme';

/**
 * Editar equipo: mismo formulario que al crearlo (sin la temporada) + zona para borrarlo.
 * Borrar exige escribir el nombre del equipo.
 */
export default function EditarEquipo() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const current = useCurrentTeam();
  const [team, setTeam] = useState<Team | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);

  useEffect(() => {
    if (id) getTeam(db, id).then(setTeam);
  }, [db, id]);

  if (!team) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const initialValues: TeamFormValues = {
    logoUri: team.logo_path,
    name: team.name,
    category: team.category,
    categoryOther: team.category_other ?? '',
    color: team.color,
    season: '',
    gender: team.gender,
    club: team.club ?? '',
    competition: team.competition ?? '',
    coach: team.coach ?? '',
    assistants: team.assistants ?? '',
  };

  const save = async (values: TeamFormValues & { category: NonNullable<TeamFormValues['category']> }) => {
    const oldLogo = team.logo_path;
    let logoPath = values.logoUri;
    // Escudo nuevo elegido (imagen temporal) → guardarlo de forma permanente
    if (values.logoUri && values.logoUri !== oldLogo) {
      logoPath = await persistImage(values.logoUri, 'logos');
    }
    await updateTeam(db, team.id, { ...values, logoPath });
    // Si el escudo ha cambiado o se ha quitado, borrar el archivo antiguo
    if (oldLogo && oldLogo !== logoPath) deleteImage(oldLogo);
    if (current.team?.id === team.id) await current.refresh();
    router.back();
  };

  const remove = async () => {
    const images = await deleteTeam(db, team.id);
    images.forEach(deleteImage);
    setConfirmVisible(false);
    if (current.team?.id === team.id) {
      // Era el equipo abierto: volver directamente a la elección de equipo (saltando sus pestañas)
      router.dismissTo('/equipos');
      current.clear();
    } else {
      router.back();
    }
  };

  return (
    <>
      <TeamForm
        initialValues={initialValues}
        showSeason={false}
        submitLabel="Guardar cambios"
        onSubmit={save}
        footer={
          <View style={styles.dangerZone}>
            <Text style={styles.dangerTitle}>Zona peligrosa</Text>
            <Text style={styles.dangerText}>
              Borrar el equipo elimina también sus temporadas, jugadores, partidos y estadísticas.
              No se puede deshacer.
            </Text>
            <SmallButton label="Borrar equipo" icon="trash-outline" variant="danger" onPress={() => setConfirmVisible(true)} />
          </View>
        }
      />
      <ConfirmDeleteModal
        visible={confirmVisible}
        confirmText={team.name}
        title="¿Borrar este equipo?"
        message={`Se borrarán "${team.name}" y todos sus datos (temporadas, jugadores, partidos y estadísticas). Esta acción no se puede deshacer. Si quieres conservarlos, haz antes una copia de seguridad.`}
        onCancel={() => setConfirmVisible(false)}
        onConfirm={remove}
      />
    </>
  );
}

const styles = createStyles({
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerZone: {
    marginTop: SPACING.xl,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
    alignItems: 'flex-start',
  },
  dangerTitle: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  dangerText: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
});
