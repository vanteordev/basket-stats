import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import TeamForm, { type TeamFormValues } from '@/components/TeamForm';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { createTeam, currentSeason } from '@/db/teams';
import { DEFAULT_TEAM_COLOR } from '@/lib/colors';
import { persistImage } from '@/lib/images';
import { parseSeason } from '@/lib/seasons';

const EMPTY: TeamFormValues = {
  logoUri: null,
  name: '',
  category: null,
  categoryOther: '',
  color: DEFAULT_TEAM_COLOR,
  season: currentSeason().name,
  gender: null,
  club: '',
  competition: '',
  coach: '',
  assistants: '',
};

/**
 * Pantalla 4 — Crear equipo.
 * Se llega desde el primer uso ("Crear mi equipo") o desde la elección de equipo ("Añadir equipo").
 */
export default function NuevoEquipo() {
  const db = useSQLiteContext();
  const { selectTeam } = useCurrentTeam();

  const save = async (values: TeamFormValues & { category: NonNullable<TeamFormValues['category']> }) => {
    const logoPath = values.logoUri ? await persistImage(values.logoUri, 'logos') : null;
    const season = parseSeason(values.season)!; // ya validada por el formulario
    const teamId = await createTeam(db, {
      ...values,
      logoPath,
      seasonName: season.name,
      seasonStartYear: season.startYear,
    });
    await selectTeam(teamId); // el equipo recién creado pasa a ser el equipo actual
    router.replace({ pathname: '/equipo/creado', params: { id: teamId } });
  };

  return <TeamForm initialValues={EMPTY} showSeason submitLabel="Guardar equipo" onSubmit={save} />;
}
