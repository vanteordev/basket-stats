import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import LoadingScreen, { BOUNCE_PERIOD_MS } from '@/components/LoadingScreen';
import { teamInitials } from '@/components/TeamBadge';
import { getStartupTeam, type Team } from '@/db/teams';
import { COLORS, DESIGN } from '@/theme';

/**
 * Tiempo mínimo que se ve la pantalla de carga, según el diseño elegido (botón 🎨):
 * balón = dos botes completos (1,8 s), corta = un bote (0,9 s), ninguna = nada (lo que pide Apple:
 * "arrancar al instante").
 */
const BOUNCES = { balon: 2, corta: 1, ninguna: 0 } as const;
const MIN_LOADING_MS = BOUNCE_PERIOD_MS * BOUNCES[DESIGN.loadingScreen];
const SHOW_LOADING = DESIGN.loadingScreen !== 'ninguna';

/**
 * Pantalla 1 — Carga.
 * Decide a dónde ir:
 *  - Si ya hay algún equipo en el dispositivo → elegir equipo (con el escudo del último usado en la carga).
 *    Se pasa justo cuando el balón toca el suelo, y "Elige equipo" hace la transición lateral
 *    (la carga sale por la izquierda como una foto) con estos mismos datos: ver equipos.tsx.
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

      // Salir en un bote completo (balón en el suelo), nunca antes del mínimo
      const elapsed = Date.now() - startedAt;
      const leaveAt = SHOW_LOADING
        ? Math.max(MIN_LOADING_MS, Math.ceil(elapsed / BOUNCE_PERIOD_MS) * BOUNCE_PERIOD_MS)
        : elapsed;
      setTimeout(() => {
        if (cancelled) return;
        if (!startupTeam) {
          router.replace('/bienvenida');
          return;
        }
        if (!SHOW_LOADING) {
          router.replace('/equipos');
          return;
        }
        router.replace({
          pathname: '/equipos',
          params: {
            entrada: 'carga',
            t: String(leaveAt),
            logo: startupTeam.logo_path ?? '',
            color: startupTeam.color ?? '',
            initials: teamInitials(startupTeam.name),
          },
        });
      }, leaveAt - elapsed);
    })();

    return () => {
      cancelled = true;
    };
  }, [db]);

  if (!SHOW_LOADING) return <View style={{ flex: 1, backgroundColor: COLORS.background }} />;

  return (
    <LoadingScreen
      teamLogoUri={team?.logo_path}
      teamColor={team?.color}
      teamInitials={team ? teamInitials(team.name) : null}
    />
  );
}
