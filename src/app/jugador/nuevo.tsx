import { useState } from 'react';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Notice from '@/components/Notice';
import PlayerForm, { EMPTY_PLAYER, type SaveMode } from '@/components/PlayerForm';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { createPlayer, isNumberTaken, type PlayerInput } from '@/db/players';
import { persistImage } from '@/lib/images';
import { playerShortName } from '@/lib/text';

/**
 * Pantalla 2 (alta) — Nuevo jugador en la plantilla de la temporada que se está viendo.
 * Se llega desde Plantilla ("Añadir jugador") y desde "¡Equipo creado!" ("Añadir jugadores").
 * "Guardar y añadir otro" deja el formulario limpio para meter toda la plantilla seguida.
 */
export default function NuevoJugador() {
  const db = useSQLiteContext();
  const { team, season } = useCurrentTeam();
  // Cambiar la key vacía el formulario tras "Guardar y añadir otro"
  const [formKey, setFormKey] = useState(0);
  const [added, setAdded] = useState<string[]>([]);

  if (!team || !season) return null;

  const save = async (input: PlayerInput & { photoUri: string | null }, mode: SaveMode) => {
    const photoPath = input.photoUri ? await persistImage(input.photoUri, 'players') : null;
    await createPlayer(db, team.id, season.id, { ...input, photoPath });
    if (mode === 'close') {
      router.back();
    } else {
      setAdded((a) => [...a, `${playerShortName({ first_name: input.firstName, last_name: input.lastName, nickname: input.nickname })} (${input.number})`]);
      setFormKey((k) => k + 1);
    }
  };

  return (
    <PlayerForm
        key={formKey}
        header={
          added.length > 0 && <Notice variant="info">✅ Añadidos: {added.join(', ')}</Notice>
        }
        initialValues={EMPTY_PLAYER}
        teamColor={team.color}
        submitLabel={added.length > 0 ? 'Guardar y terminar' : 'Guardar jugador'}
        allowAddAnother
        isNumberTaken={(n) => isNumberTaken(db, season.id, n)}
        onSubmit={save}
      />
  );
}
