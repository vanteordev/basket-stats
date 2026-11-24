import ComingSoon from '@/components/ComingSoon';
import TabScreen from '@/components/TabScreen';

/** Pestaña Estadísticas. PENDIENTE: estadísticas de temporada del equipo, jugadores y quintetos. */
export default function Estadisticas() {
  return (
    <TabScreen scroll={false}>
      <ComingSoon
        title="Estadísticas"
        description="Aquí verás las estadísticas de la temporada del equipo, de cada jugador y de los quintetos."
      />
    </TabScreen>
  );
}
