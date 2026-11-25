import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import ConfirmDeleteModal from '@/components/ConfirmDeleteModal';
import Notice from '@/components/Notice';
import PlayerForm, { type PlayerFormValues } from '@/components/PlayerForm';
import SmallButton from '@/components/SmallButton';
import { useCurrentTeam } from '@/context/CurrentTeam';
import {
  deletePlayer,
  getPlayer,
  getPlayerNumber,
  isNumberTaken,
  removeFromSeason,
  updatePlayer,
  type Player,
  type PlayerInput,
} from '@/db/players';
import { formatDisplayDate } from '@/lib/dates';
import { deleteImage, persistImage } from '@/lib/images';
import { playerFullName } from '@/lib/text';
import { COLORS, createStyles, SPACING } from '@/theme';

/**
 * Pantalla 2 (edición) — Editar jugador. Se llega desde su ficha.
 * Abajo: dar de baja en la temporada (conserva su historial) o borrarlo del todo.
 */
export default function EditarJugador() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team, season } = useCurrentTeam();
  const [player, setPlayer] = useState<Player | null>(null);
  const [number, setNumber] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!id || !season) return;
    Promise.all([getPlayer(db, id), getPlayerNumber(db, id, season.id)]).then(([p, n]) => {
      setPlayer(p);
      setNumber(n);
      setLoaded(true);
    });
  }, [db, id, season]);

  if (!team || !season || !loaded || !player) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const inSeason = number !== null;
  const fullName = playerFullName(player);

  const initialValues: PlayerFormValues = {
    photoUri: player.photo_path,
    firstName: player.first_name,
    lastName: player.last_name ?? '',
    number: number ?? '',
    nickname: player.nickname ?? '',
    position: player.position,
    birthDate: formatDisplayDate(player.birth_date),
    height: player.height_cm?.toString() ?? '',
    weight: player.weight_kg?.toString() ?? '',
    hand: player.hand,
    notes: player.notes ?? '',
  };

  const save = async (input: PlayerInput & { photoUri: string | null }) => {
    const oldPhoto = player.photo_path;
    let photoPath = input.photoUri;
    if (input.photoUri && input.photoUri !== oldPhoto) {
      photoPath = await persistImage(input.photoUri, 'players');
    }
    await updatePlayer(db, player.id, season.id, { ...input, photoPath });
    if (oldPhoto && oldPhoto !== photoPath) deleteImage(oldPhoto);
    router.back();
  };

  const confirmRemoveFromSeason = () =>
    Alert.alert(
      'Dar de baja',
      `${fullName} dejará de aparecer en la plantilla de ${season.name}. Su historial y sus estadísticas se conservan, y podrás recuperarlo cuando quieras.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Dar de baja',
          style: 'destructive',
          onPress: async () => {
            await removeFromSeason(db, player.id, season.id);
            router.back();
          },
        },
      ],
    );

  const remove = async () => {
    const photo = await deletePlayer(db, player.id);
    deleteImage(photo);
    setConfirmDelete(false);
    router.back(); // la ficha detecta que ya no existe y vuelve a la plantilla
  };

  return (
    <>
      <PlayerForm
        initialValues={initialValues}
        header={
          !inSeason && (
            <Notice variant="warning">
              No está en la plantilla de {season.name}. Al guardar se añadirá con el dorsal que
              escribas.
            </Notice>
          )
        }
        teamColor={team.color}
        submitLabel="Guardar cambios"
        isNumberTaken={(n) => isNumberTaken(db, season.id, n, player.id)}
        onSubmit={save}
        footer={
          <View style={styles.dangerZone}>
            <Text style={styles.dangerTitle}>Zona peligrosa</Text>
            {inSeason && (
              <>
                <Text style={styles.dangerText}>
                  ¿Ya no está en el equipo? Dalo de baja: desaparece de la plantilla de esta temporada
                  pero se conservan sus datos.
                </Text>
                <SmallButton label="Dar de baja en esta temporada" onPress={confirmRemoveFromSeason} />
              </>
            )}
            <Text style={styles.dangerText}>
              Borrar el jugador elimina su ficha y todas sus estadísticas de todas las temporadas. No
              se puede deshacer.
            </Text>
            <SmallButton label="Borrar jugador" icon="trash-outline" variant="danger" onPress={() => setConfirmDelete(true)} />
          </View>
        }
      />
      <ConfirmDeleteModal
        visible={confirmDelete}
        confirmText={player.first_name}
        title="¿Borrar este jugador?"
        message={`Se borrarán la ficha de ${fullName} y todas sus estadísticas. Esta acción no se puede deshacer.`}
        onCancel={() => setConfirmDelete(false)}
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
    marginTop: SPACING.sm,
  },
});
