import ComingSoon from '@/components/ComingSoon';
import TabScreen from '@/components/TabScreen';

/** Pestaña Partidos. PENDIENTE: lista de partidos de la temporada. */
export default function Partidos() {
  return (
    <TabScreen scroll={false}>
      <ComingSoon title="Partidos" description="Aquí aparecerán los partidos de la temporada." />
    </TabScreen>
  );
}
