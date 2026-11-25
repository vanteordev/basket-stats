/**
 * Prueba de PANTALLA del partido en directo: se dibuja la pantalla real con la base de datos real
 * y se juega un trozo de partido pulsando botones como el entrenador.
 */
import { Alert } from 'react-native';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { createTestDb, type TestDb } from '../test-utils/sqlite';
import { seedMatch } from '../test-utils/fixtures';
import { renderScreen, setTestDb, setTestParams } from '../test-utils/screen';
import { startMatch, listEvents } from '@/db/events';
import { getMatch } from '@/db/matches';
import { TEMPLATE_KEYS } from '@/lib/stats/catalog';
import PartidoDirecto from '@/app/partido/directo/[id]';

// Los módulos nativos y la navegación se simulan en jest.setup.tsx
const mockRouter = jest.requireMock<{ router: Record<string, jest.Mock> }>('expo-router').router;

let db: TestDb;
let ids: Awaited<ReturnType<typeof seedMatch>>;

/** Pulsa y espera a que se guarde y se repinte */
const press = async (el: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    fireEvent.press(el);
  });
};

async function openLive(statsConfig = TEMPLATE_KEYS.completo, opponentMode: 'equipo' | 'jugadores' | 'marcador' = 'equipo') {
  db = await createTestDb();
  ids = await seedMatch(db, { statsConfig, opponentMode, statsTemplate: 'personalizado' });
  await startMatch(db, ids.matchId);
  setTestDb(db);
  setTestParams({ id: ids.matchId });
  await renderScreen(<PartidoDirecto />);
  await screen.findByText('Toca un jugador (o RIVAL) y después la acción');
}

const events = async () => (await listEvents(db, ids.matchId)).filter((e) => e.type !== 'period_start' && e.type !== 'lineup');

beforeEach(() => jest.clearAllMocks());

describe('Partido en directo (pantalla)', () => {
  it('muestra a los 5 titulares, el reloj completo y el marcador a cero', async () => {
    await openLive();
    for (const n of ['Ana', 'Bea', 'Carla', 'Dani', 'Eva']) expect(screen.getByLabelText(new RegExp(`Jugador \\d+ ${n}`))).toBeTruthy();
    expect(screen.queryByLabelText(/Jugador \d+ Fran/)).toBeNull(); // suplente
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(screen.getAllByText('0')).toHaveLength(2);
  });

  it('jugador → canasta de 2 → (mapa de tiro: sin posición) → se guarda y sube el marcador; propone la asistencia', async () => {
    await openLive();
    await press(screen.getByLabelText('Jugador 4 Ana'));
    await press(screen.getByText('2 ✓'));
    await press(screen.getByText('Sin posición'));
    await waitFor(async () => expect((await events()).length).toBe(1));
    const [shot] = await events();
    expect(shot).toMatchObject({ type: 'fg2', made: 1, team: 'us', player_id: ids.players[0] });
    expect(screen.getByText('2')).toBeTruthy();
    expect((await getMatch(db, ids.matchId))!.our_score).toBe(2);

    // Asistencia a un toque (dorsal 5 = Bea)
    expect(screen.getByText('¿Asistencia de…?')).toBeTruthy();
    await press(screen.getByLabelText('Asistencia de 5'));
    await waitFor(async () => expect((await events()).map((e) => e.type)).toEqual(['fg2', 'ast']));
    expect((await events())[1].player_id).toBe(ids.players[1]);
  });

  it('las acciones están desactivadas hasta elegir jugador', async () => {
    await openLive();
    await press(screen.getByText('Pérdida'));
    expect((await events()).length).toBe(0);
  });

  it('tras un fallo propone el rebote; "Rival" lo apunta al rival', async () => {
    await openLive(TEMPLATE_KEYS.basico); // sin mapa de tiro
    await press(screen.getByLabelText('Jugador 6 Carla'));
    await press(screen.getByText('3 ✗'));
    expect(screen.getByText('¿Rebote?')).toBeTruthy();
    await press(screen.getByLabelText('Rebote del rival'));
    await waitFor(async () => expect((await events()).map((e) => [e.type, e.team])).toEqual([['fg3', 'us'], ['reb_def', 'them']]));
  });

  it('deshacer borra la última jugada', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByLabelText('Jugador 4 Ana'));
    await press(screen.getByText('Falta'));
    await waitFor(async () => expect((await events()).length).toBe(1));
    await press(screen.getByLabelText('Deshacer la última jugada'));
    await waitFor(async () => expect((await events()).length).toBe(0));
  });

  it('rival como equipo: RIVAL → triple', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByText('RIVAL'));
    await press(screen.getByText('3 ✓'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.their_score).toBe(3));
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('rival jugador a jugador: pide el dorsal', async () => {
    await openLive(TEMPLATE_KEYS.basico, 'jugadores');
    await press(screen.getByText('RIVAL (con dorsal)'));
    await press(screen.getByText('2 ✓'));
    await press(screen.getByText('1'));
    await press(screen.getByText('2'));
    await press(screen.getByText('Aceptar'));
    await waitFor(async () => expect((await events())[0]).toMatchObject({ team: 'them', opp_number: '12', type: 'fg2' }));
  });

  it('rival solo marcador: botones +1 +2 +3', async () => {
    await openLive(TEMPLATE_KEYS.basico, 'marcador');
    expect(screen.queryByText('RIVAL')).toBeNull();
    await press(screen.getByText('+3'));
    await press(screen.getByText('+1'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.their_score).toBe(4));
  });

  it('cambios: sale Ana (4) y entra Fran (9) → nuevo quinteto guardado y en pantalla', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByText('Cambios'));
    // En la ventana: primero quién sale, luego quién entra
    await press(screen.getAllByText('Ana').at(-1)!);
    await press(screen.getByText('Fran'));
    await press(screen.getByText('Confirmar'));
    await waitFor(async () => {
      const lineups = (await listEvents(db, ids.matchId)).filter((e) => e.type === 'lineup');
      expect(lineups).toHaveLength(2);
      expect(JSON.parse(lineups[1].extra!).onCourt).toContain(ids.players[5]);
      expect(JSON.parse(lineups[1].extra!).onCourt).not.toContain(ids.players[0]);
    });
    expect(screen.getByLabelText('Jugador 9 Fran')).toBeTruthy();
  });

  it('reloj: arrancar y parar guarda el estado (sobrevive a cerrar la app)', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByLabelText('Arrancar reloj'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.clock_started_at).not.toBeNull());
    await press(screen.getByLabelText('Parar reloj'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.clock_started_at).toBeNull());
  });

  it('menú → terminar el cuarto → panel de fin de periodo → empezar el 2º cuarto', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByLabelText('Menú del partido'));
    await press(screen.getByText(/Terminar 1º cuarto ahora/));
    await screen.findByText('Fin del 1º cuarto');
    await press(screen.getByText('Empezar 2º cuarto'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.current_period).toBe(2));
    await screen.findByText('2C');
  });

  it('finalizar partido → terminado y va al resumen', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    });
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByLabelText('Menú del partido'));
    await press(screen.getByText('🏁  Finalizar partido'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.status).toBe('finalizado'));
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/partido/[id]', params: { id: ids.matchId } });
  });

  it('solo aparecen los botones de las estadísticas activas', async () => {
    await openLive(['tiros']);
    expect(screen.getByText('2 ✓')).toBeTruthy();
    expect(screen.queryByText('Asist.')).toBeNull();
    expect(screen.queryByText('Pérdida')).toBeNull();
    expect(screen.queryByText('Cambios')).toBeNull(); // sin cambios: se ve toda la convocatoria
    expect(screen.getByLabelText('Jugador 11 Hugo')).toBeTruthy();
  });
});
