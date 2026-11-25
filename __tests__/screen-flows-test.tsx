/**
 * Pruebas de PANTALLAS (flujos completos con la base de datos real): preparar partido, alta de
 * jugador, resumen del partido + PDF, jugada a jugada, estadísticas, plantilla, temporadas,
 * entrenamientos, imagen del resultado y ficha del jugador.
 */
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { createTestDb, type TestDb } from '../test-utils/sqlite';
import { seedMatch, seedTeam } from '../test-utils/fixtures';
import { renderScreen, setTestDb, setTestParams } from '../test-utils/screen';
import { addEvent, endPeriod, finishMatch, listEvents, startMatch } from '@/db/events';
import { getMatch } from '@/db/matches';
import { listRoster, removeFromSeason } from '@/db/players';
import { listSeasons } from '@/db/teams';
import { getKit, listTrainings } from '@/db/trainings';
import { canDoWithKit } from '@/lib/training/equipment';
import { drillById } from '@/lib/training/drills';
import { TEMPLATE_KEYS } from '@/lib/stats/catalog';
import PrepararPartido from '@/app/partido/preparar';
import NuevoJugador from '@/app/jugador/nuevo';
import ResumenPartido from '@/app/partido/[id]';
import Jugadas from '@/app/partido/jugadas/[id]';
import Estadisticas from '@/app/(tabs)/estadisticas';
import Plantilla from '@/app/(tabs)/plantilla';
import NuevaTemporada from '@/app/equipo/temporada-nueva';
import NuevoEntrenamiento from '@/app/entrenamientos/nuevo';
import ImagenResultado from '@/app/partido/imagen/[id]';
import FichaJugador from '@/app/jugador/[id]';
import Equipos from '@/app/equipos';

const router = jest.requireMock<{ router: Record<string, jest.Mock> }>('expo-router').router;
let db: TestDb;

const press = async (el: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    fireEvent.press(el);
  });
};
const type = async (el: Parameters<typeof fireEvent.changeText>[0], text: string) => {
  await act(async () => {
    fireEvent.changeText(el, text);
  });
};

beforeEach(async () => {
  jest.clearAllMocks();
  db = await createTestDb();
  setTestDb(db);
  setTestParams({});
});

/** Partido terminado: Ana: triple, canasta de 2 y un fallo (5 pts); Bea asiste; el rival mete 4 → 5-4 */
async function finishedMatch() {
  const ids = await seedMatch(db, { statsConfig: TEMPLATE_KEYS.completo });
  await startMatch(db, ids.matchId);
  const add = (e: Parameters<typeof addEvent>[2]) => addEvent(db, ids.matchId, e);
  await add({ period: 1, clockMs: 550_000, team: 'us', type: 'fg3', playerId: ids.players[0], made: true, x: 0.5, y: 0.8 });
  await add({ period: 1, clockMs: 540_000, team: 'us', type: 'ast', playerId: ids.players[1] });
  await add({ period: 1, clockMs: 500_000, team: 'them', type: 'fg2', made: true });
  await add({ period: 1, clockMs: 400_000, team: 'us', type: 'fg2', playerId: ids.players[0], made: true, x: 0.5, y: 0.1 });
  await add({ period: 1, clockMs: 300_000, team: 'us', type: 'fg2', playerId: ids.players[0], made: false, x: 0.4, y: 0.1 });
  await add({ period: 1, clockMs: 200_000, team: 'them', type: 'fg2', made: true });
  await endPeriod(db, ids.matchId, 1, 0);
  await finishMatch(db, ids.matchId);
  return ids;
}

describe('Preparar partido (pantalla)', () => {
  it('sin rival no deja avanzar y lo explica', async () => {
    await seedTeam(db);
    await renderScreen(<PrepararPartido />);
    await press(await screen.findByText('Siguiente'));
    expect(screen.getByText('• Escribe el nombre del rival.')).toBeTruthy();
  });

  it('flujo completo: datos → convocatoria → quinteto → empezar → partido en juego y abre el directo', async () => {
    await seedTeam(db);
    await renderScreen(<PrepararPartido />);
    await type(await screen.findByPlaceholderText('Ej.: CB Torrejón'), 'CB Torrejón');
    await press(screen.getByText('Siguiente'));
    expect(screen.getByText(/8 convocados/)).toBeTruthy(); // ≤12 → todos convocados
    await press(screen.getByText('Siguiente'));
    for (const n of ['Ana', 'Bea', 'Carla', 'Dani', 'Eva']) await press(screen.getByText(n));
    expect(screen.getByText('Quinteto inicial: 5/5')).toBeTruthy();
    await press(screen.getByText('Siguiente'));
    expect(screen.getByText('Jugador a jugador')).toBeTruthy();
    await press(screen.getByText('▶  Empezar partido'));
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    const matchId = router.replace.mock.calls[0][0].params.id;
    const m = (await getMatch(db, matchId))!;
    expect(m).toMatchObject({ opponent: 'CB Torrejón', status: 'en_juego' });
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/partido/directo/[id]', params: { id: matchId } });
  });

  it('empezar sin quinteto lleva al paso con el problema', async () => {
    await seedTeam(db);
    await renderScreen(<PrepararPartido />);
    await type(await screen.findByPlaceholderText('Ej.: CB Torrejón'), 'Rival');
    await press(screen.getByText('4'));
    await press(screen.getByText('▶  Empezar partido'));
    expect(screen.getByText(/Elige 5 jugadores para el quinteto inicial/)).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('"Guardar para más tarde" deja el partido pendiente', async () => {
    const { seasonId } = await seedTeam(db);
    await renderScreen(<PrepararPartido />);
    await type(await screen.findByPlaceholderText('Ej.: CB Torrejón'), 'Rival pendiente');
    await press(screen.getByText('4'));
    await press(screen.getByText('Guardar para más tarde'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    const m = await db.getFirstAsync<{ status: string }>('SELECT status FROM matches WHERE season_id = ?', [seasonId]);
    expect(m?.status).toBe('pendiente');
  });

  it('a la carta: el selector avisa de lo que se pierde', async () => {
    await seedTeam(db);
    await renderScreen(<PrepararPartido />);
    await press(await screen.findByText('4'));
    await press(screen.getByText('A la carta'));
    await press(screen.getByText(/Elegir estadísticas/));
    await act(async () => {
      fireEvent(screen.getByLabelText('Pérdidas'), 'valueChange', false);
    });
    expect(screen.getAllByText(/Posesiones \(falta: Pérdidas\)/).length).toBeGreaterThan(0);
  });
});

describe('Nuevo jugador (pantalla)', () => {
  it('valida obligatorios, dorsal repetido y guarda varios seguidos', async () => {
    const { seasonId } = await seedTeam(db);
    await renderScreen(<NuevoJugador />);
    await press(await screen.findByText('Guardar jugador'));
    expect(screen.getByText('Escribe el nombre.')).toBeTruthy();
    expect(screen.getByText('Dorsal de 0 a 99 (también vale 00).')).toBeTruthy();

    await type(screen.getByPlaceholderText('Ej.: Juan'), 'Iker');
    await type(screen.getByPlaceholderText('7'), '4'); // ya lo lleva Ana
    await press(screen.getByText('Guardar jugador'));
    await screen.findByText('El dorsal 4 ya lo lleva otro jugador esta temporada.');

    await type(screen.getByPlaceholderText('7'), '23');
    await press(screen.getByText('Guardar y añadir otro'));
    await screen.findByText('Añadidos: Iker (23)');
    expect((await listRoster(db, seasonId)).length).toBe(9);
    // El formulario queda vacío para el siguiente
    expect(screen.getByPlaceholderText('Ej.: Juan').props.value).toBe('');
  });
});

describe('Resumen del partido (pantalla)', () => {
  it('marcador, resultado, análisis, box score, rival y PDF', async () => {
    const { matchId } = await finishedMatch();
    setTestParams({ id: matchId });
    await renderScreen(<ResumenPartido />);
    await screen.findByText('Victoria');
    expect(screen.getAllByText('5').length).toBeGreaterThan(0);
    expect(screen.getByText('Máximo anotador: Ana con 5 puntos.')).toBeTruthy();
    // Gráficas: anillos de tiro, reparto de puntos, comparativa y anotadores
    expect(screen.getByLabelText('Tiros de 2: 50%, 1 de 2')).toBeTruthy();
    expect(screen.getByLabelText('Triples: 100%, 1 de 1')).toBeTruthy();
    expect(screen.getByLabelText('Tiros libres: —, 0 de 0')).toBeTruthy();
    expect(screen.getByText('De dónde salen los puntos')).toBeTruthy();
    expect(screen.getByText('Comparativa con CB Rival')).toBeTruthy();
    expect(screen.getByLabelText('Puntos: 5 a 4')).toBeTruthy();
    expect(screen.getByLabelText('Ana: 5 pts')).toBeTruthy();

    await press(screen.getByText('Jugadores'));
    expect(screen.getByText('4 Ana')).toBeTruthy();
    expect(screen.getAllByText('Titular')).toHaveLength(5);

    await press(screen.getByText('Rival'));
    expect(screen.getAllByText('CB Rival').length).toBeGreaterThan(0);

    await press(screen.getByText('Tiro'));
    expect(screen.getByText('Pintura')).toBeTruthy();

    await press(screen.getByText('Informe PDF del partido'));
    await waitFor(() => expect(Print.printToFileAsync).toHaveBeenCalled());
    const html = (Print.printToFileAsync as jest.Mock).mock.calls[0][0].html as string;
    expect(html).toContain('CB Pruebas 5 – 4 CB Rival');
    expect(html).toContain('De dónde salen los puntos');
    expect(html).toContain('Comparativa con CB Rival');
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/informe.pdf', expect.objectContaining({ mimeType: 'application/pdf' }));
  });
});

describe('Jugada a jugada (pantalla)', () => {
  it('corregir una canasta a fallo recalcula el marcador; añadir una jugada olvidada', async () => {
    const { matchId, players } = await finishedMatch();
    setTestParams({ id: matchId });
    await renderScreen(<Jugadas />);
    await screen.findByText('Triple anotado');
    await press(screen.getByText('Triple anotado'));
    await press(screen.getByText('Fallado'));
    await press(screen.getByText('Guardar'));
    await waitFor(async () => expect((await getMatch(db, matchId))!.our_score).toBe(2));

    await press(screen.getByText('＋ Añadir jugada olvidada'));
    await press(screen.getByText('Tiro libre'));
    await press(screen.getAllByText('5 Bea').at(-1)!); // el de la ventana de edición
    await press(screen.getByText('Guardar'));
    await waitFor(async () => expect((await listEvents(db, matchId)).some((e) => e.type === 'ft' && e.player_id === players[1])).toBe(true));
    expect((await getMatch(db, matchId))!.our_score).toBe(3);
  });
});

describe('Estadísticas de temporada (pantalla)', () => {
  it('balance, promedios, tabla de jugadores y análisis con datos reales', async () => {
    await finishedMatch();
    await renderScreen(<Estadisticas />);
    await screen.findByText('Racha');
    expect(screen.getByText('V1')).toBeTruthy();
    await press(screen.getByText('Jugadores'));
    expect(screen.getByText('4 Ana')).toBeTruthy();
    await press(screen.getByText('Análisis'));
    expect(screen.getByText('Balance: 1 victorias y 0 derrotas en 1 partidos.')).toBeTruthy();
  });
});

describe('Plantilla (pantalla)', () => {
  it('lista por dorsal y recupera a un jugador dado de baja con su dorsal', async () => {
    const { seasonId, players } = await seedTeam(db);
    await removeFromSeason(db, players[0], seasonId);
    await renderScreen(<Plantilla />);
    await screen.findByText('7 jugadores');
    await press(screen.getByText('Otros jugadores del equipo (1)'));
    await press(screen.getByText('Recuperar'));
    await screen.findByText('8 jugadores');
    expect((await listRoster(db, seasonId))[0].first_name).toBe('Ana');
  });
});

describe('Nueva temporada (pantalla)', () => {
  it('propone la siguiente y copia solo a los que siguen', async () => {
    const { teamId } = await seedTeam(db);
    await renderScreen(<NuevaTemporada />);
    await screen.findByDisplayValue('2027/28');
    await press(screen.getByText('Ninguno'));
    await press(screen.getByText('Ana'));
    await press(screen.getByText('Crear temporada'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    const seasons = await listSeasons(db, teamId);
    expect(seasons[0]).toMatchObject({ name: '2027/28', players: 1 });
  });
});

describe('Planificar entrenamiento (pantalla)', () => {
  it('propone una sesión ajustada a la asistencia y la guarda', async () => {
    const { teamId } = await seedTeam(db);
    await renderScreen(<NuevoEntrenamiento />);
    await screen.findByText('8'); // asistencia = jugadores de la plantilla
    await press(screen.getByText('Proponer entrenamiento'));
    await screen.findByText(/Plan · \d+ de 90 min/);
    await press(screen.getByText('Guardar entrenamiento'));
    await waitFor(async () => expect((await listTrainings(db, teamId)).length).toBe(1));
    expect((await listTrainings(db, teamId))[0].attendance).toBe(8);
  });
  it('con el material elegido (se recuerda) solo propone lo que se puede hacer', async () => {
    const { teamId } = await seedTeam(db);
    await renderScreen(<NuevoEntrenamiento />);
    await screen.findByText('8');
    await press(screen.getByLabelText('Material disponible'));
    await press(screen.getByText('Pocos'));
    for (const label of ['Conos', 'Picas', 'Vallas bajas', 'Aros', 'Escalera de coordinación', 'Fitball', 'Disco de equilibrio o BOSU', 'Gomas elásticas', 'Balón medicinal', 'Pelotas de tenis']) {
      await press(screen.getByLabelText(label));
    }
    await waitFor(async () => expect(await getKit(db, teamId)).toEqual({ items: [], balls: 'few' }));
    expect(screen.getByText('Balones: pocos · sin material')).toBeTruthy();
    await press(screen.getByText('Proponer entrenamiento'));
    await screen.findByText(/Plan · \d+ de 90 min/);
    await press(screen.getByText('Otra propuesta'));
    await screen.findByText(/Plan · \d+ de 90 min/);
    await press(screen.getByText('Guardar entrenamiento'));
    await waitFor(async () => expect((await listTrainings(db, teamId)).length).toBe(1));
    const plan = JSON.parse((await listTrainings(db, teamId))[0].drills) as { drillId: string }[];
    expect(plan.length).toBeGreaterThan(2);
    for (const p of plan) expect(canDoWithKit(drillById(p.drillId)!, { items: [], balls: 'few' })).toBe(true);
  });
});

describe('Imagen del resultado (pantalla)', () => {
  it('muestra el resultado y lo comparte como imagen', async () => {
    const { matchId } = await finishedMatch();
    setTestParams({ id: matchId });
    await renderScreen(<ImagenResultado />);
    await screen.findByText('¡VICTORIA!');
    expect(screen.getByText('5-4')).toBeTruthy();
    await press(screen.getByText('Compartir imagen'));
    await waitFor(() => expect(captureRef).toHaveBeenCalled());
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/resultado.png', expect.objectContaining({ mimeType: 'image/png' }));
  });
});

describe('Ficha del jugador (pantalla)', () => {
  it('promedios, partido a partido y PDF', async () => {
    const { players } = await finishedMatch();
    setTestParams({ id: players[0] });
    await renderScreen(<FichaJugador />);
    await screen.findByText('Partido a partido');
    expect(screen.getByText('CB Rival')).toBeTruthy();
    await press(screen.getByText('Ficha en PDF'));
    await waitFor(() => expect(Print.printToFileAsync).toHaveBeenCalled());
    expect((Print.printToFileAsync as jest.Mock).mock.calls[0][0].html).toContain('#4 Ana');
  });
});

describe('Elige equipo (pantalla)', () => {
  it('llegando desde la carga (transición lateral) se ven los equipos y se puede entrar', async () => {
    await seedTeam(db, 'CB Pruebas');
    setTestParams({ entrada: 'carga', t: '1800', logo: '', color: '#1565C0', initials: 'CP' });
    await renderScreen(<Equipos />);
    await press(await screen.findByText('CB Pruebas'));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/inicio'));
  });

  it('llegando desde otro sitio (sin transición) también', async () => {
    await seedTeam(db, 'CB Pruebas');
    await renderScreen(<Equipos />);
    expect(await screen.findByText('CB Pruebas')).toBeTruthy();
  });
});
