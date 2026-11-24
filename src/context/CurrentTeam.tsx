import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { getCurrentSeason, getSetting, getTeam, setSetting, type Team } from '@/db/teams';

type Season = { id: string; name: string; start_year: number };

type CurrentTeamValue = {
  /** Equipo con el que se está trabajando ahora (null si no se ha elegido) */
  team: Team | null;
  /** Temporada activa de ese equipo */
  season: Season | null;
  /** Elegir equipo (lo recuerda para la próxima vez) */
  selectTeam: (teamId: string) => Promise<void>;
  /** Volver a leer el equipo de la BD (tras editarlo) */
  refresh: () => Promise<void>;
  /** Olvidar el equipo actual (p. ej. si se ha borrado) */
  clear: () => void;
};

const CurrentTeamContext = createContext<CurrentTeamValue | null>(null);

/**
 * Guarda en memoria el equipo elegido para que todas las pantallas (inicio, plantilla,
 * partidos…) lo compartan sin volver a preguntarlo.
 */
export function CurrentTeamProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [team, setTeam] = useState<Team | null>(null);
  const [season, setSeason] = useState<Season | null>(null);

  const load = useCallback(
    async (teamId: string | null) => {
      if (!teamId) {
        setTeam(null);
        setSeason(null);
        return;
      }
      const [t, s] = await Promise.all([getTeam(db, teamId), getCurrentSeason(db, teamId)]);
      setTeam(t);
      setSeason(s);
    },
    [db],
  );

  // Al arrancar, recuperar el último equipo usado (para mostrarlo en la carga y marcarlo en la lista)
  useEffect(() => {
    getSetting(db, 'last_team_id').then(load);
  }, [db, load]);

  const selectTeam = useCallback(
    async (teamId: string) => {
      await setSetting(db, 'last_team_id', teamId);
      await load(teamId);
    },
    [db, load],
  );

  const refresh = useCallback(() => load(team?.id ?? null), [load, team?.id]);
  const clear = useCallback(() => {
    setTeam(null);
    setSeason(null);
  }, []);

  return (
    <CurrentTeamContext.Provider value={{ team, season, selectTeam, refresh, clear }}>
      {children}
    </CurrentTeamContext.Provider>
  );
}

export function useCurrentTeam() {
  const ctx = useContext(CurrentTeamContext);
  if (!ctx) throw new Error('useCurrentTeam debe usarse dentro de <CurrentTeamProvider>');
  return ctx;
}
