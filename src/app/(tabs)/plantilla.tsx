import ComingSoon from '@/components/ComingSoon';
import TabScreen from '@/components/TabScreen';

/** Pestaña Plantilla. PENDIENTE: lista de jugadores y alta/edición. */
export default function Plantilla() {
  return (
    <TabScreen scroll={false}>
      <ComingSoon title="Plantilla" description="Aquí verás y gestionarás a los jugadores del equipo." />
    </TabScreen>
  );
}
