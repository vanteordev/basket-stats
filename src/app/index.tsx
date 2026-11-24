import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import LoadingScreen from '@/components/LoadingScreen';
import { teamInitials } from '@/components/TeamBadge';
import { getStartupTeam, type Team } from '@/db/teams';

/** Tiempo mínimo que se ve la pantalla de carga (para que la animación no sea un parpadeo) */
const MIN_LOADING_MS = 2000;

/**
 * Pantalla 1 — Carga.
 * Decide a dónde ir:
 *  - Si ya hay algún equipo en el dispositivo → elegir equipo (con el escudo del último usado en la carga).
 *  - Si no hay ninguno (primer uso) → bienvenida.
 */
export default function Index() {
  const db = useSQLiteContext();
  const [team, setTeam] = useState<Team | null>(null);

  useEffect(() => {
    let cancelled = false;
    const startedAt = Date.now();

    (async () => {
      const startupTeam = await getStartupTeam(db);
      if (cancelled) return;
      setTeam(startupTeam);

      const remaining = Math.max(0, MIN_LOADING_MS - (Date.now() - startedAt));
      setTimeout(() => {
        if (cancelled) return;
        router.replace(startupTeam ? '/equipos' : '/bienvenida');
      }, remaining);
    })();

    return () => {
      cancelled = true;
    };
  }, [db]);

  return (
    <LoadingScreen
      teamLogoUri={team?.logo_path}
      teamColor={team?.color}
      teamInitials={team ? teamInitials(team.name) : null}
    />
  );
}
