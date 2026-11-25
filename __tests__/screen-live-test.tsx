/**
 * Prueba de PANTALLA del partido en directo: se dibuja la pantalla real con la base de datos real
 * y se juega un trozo de partido pulsando como el entrenador. Los tiros de campo se apuntan tocando
 * el campo completo (se simula el toque en las coordenadas de pantalla de un punto del campo).
 */
import { Alert } from 'react-native';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { createTestDb, type TestDb } from '../test-utils/sqlite';
import { seedMatch } from '../test-utils/fixtures';
import { renderScreen, setTestDb, setTestParams } from '../test-utils/screen';
import { startMatch, listEvents } from '@/db/events';
import { getMatch } from '@/db/matches';
import { TEMPLATE_KEYS } from '@/lib/stats/catalog';
import { aspectOf, courtToScreen, type CourtOrientation } from '@/lib/stats/fullCourt';
import PartidoDirecto from '@/app/partido/directo/[id]';

// Los módulos nativos y la navegación se simulan en jest.setup.tsx
const mockRouter = jest.requireMock<{ router: Record<string, jest.Mock> }>('expo-router').router;

let db: TestDb;
let ids: Awaited<ReturnType<typeof seedMatch>>;
let orientation: CourtOrientation = 'vertical';

const IDLE_HINT = 'Tiro: toca el campo donde fue. Otras acciones: toca un jugador.';
/** Hueco que deja la pantalla para el campo (se simula el onLayout) */
const LAYOUT = { vertical: { width: 300, height: 600 }, horizontal: { width: 600, height: 400 } };

/** Pulsa y espera a que se guarde y se repinte */
const press = async (el: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    fireEvent.press(el);
  });
};

/** Tamaño del dibujo del campo dentro del hueco (misma cuenta que FullCourt) */
function courtSize(o: CourtOrientation) {
  const box = LAYOUT[o];
  const aspect = aspectOf(o);
  const availH = box.height - (o === 'horizontal' ? 30 : 60);
  let w = box.width;
  let h = w / aspect;
  if (h > availH) {
    h = availH;
    w = h * aspect;
  }
  return { w, h };
}

/** Toca el campo en el punto (l, a) en metros. Atacamos la canasta B (l = 28) en la 1ª parte */
async function tapCourt(l: number, a: number) {
  const { w, h } = courtSize(orientation);
  const { px, py } = courtToScreen(l, a, w, h, orientation);
  await act(async () => {
    fireEvent.press(screen.getByLabelText('Campo: toca desde dónde fue el tiro'), { nativeEvent: { locationX: px, locationY: py } });
  });
}

async function openLive(statsConfig = TEMPLATE_KEYS.completo, opponentMode: 'equipo' | 'jugadores' | 'marcador' = 'equipo') {
  db = await createTestDb();
  ids = await seedMatch(db, { statsConfig, opponentMode, statsTemplate: 'personalizado' });
  await startMatch(db, ids.matchId);
  setTestDb(db);
  setTestParams({ id: ids.matchId });
  await renderScreen(<PartidoDirecto />);
  await screen.findByText(IDLE_HINT);
  await act(async () => {
    fireEvent(screen.getByTestId('court-area'), 'layout', { nativeEvent: { layout: LAYOUT[orientation] } });
  });
}

const events = async () => (await listEvents(db, ids.matchId)).filter((e) => e.type !== 'period_start' && e.type !== 'lineup');

beforeEach(() => {
  jest.clearAllMocks();
  orientation = 'vertical';
});
afterEach(() => jest.restoreAllMocks());

describe('Partido en directo (pantalla)', () => {
  it('muestra a los 5 titulares, el reloj completo, el marcador a cero y el campo con quién ataca cada canasta', async () => {
    await openLive();
    for (const n of ['Ana', 'Bea', 'Carla', 'Dani', 'Eva']) expect(screen.getByLabelText(new RegExp(`Jugador \\d+ ${n}`))).toBeTruthy();
    expect(screen.queryByLabelText(/Jugador \d+ Fran/)).toBeNull(); // suplente
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(screen.getAllByText('0')).toHaveLength(2);
    expect(screen.getByLabelText('Campo: toca desde dónde fue el tiro')).toBeTruthy();
    expect(screen.getAllByText('CB Pruebas').length).toBeGreaterThan(1); // marcador + canasta
    expect(screen.getAllByText('CB Rival').length).toBeGreaterThan(1);
  });

  it('campo → jugador → Anotado: guarda la canasta de 2 con su posición y propone la asistencia', async () => {
    await openLive();
    await tapCourt(25, 7.5); // 3 m del fondo, centrado
    expect(screen.getByText('Tiro de 2: ¿quién lo tiró?')).toBeTruthy();
    expect(screen.getByLabelText('Tiro de 2')).toBeTruthy(); // etiqueta junto al punto
    await press(screen.getByLabelText('Jugador 4 Ana'));
    expect(screen.getByText('Tiro de 2 · 4 · Ana')).toBeTruthy();
    await press(screen.getByText('Anotado'));
    await waitFor(async () => expect((await events()).length).toBe(1));
    const [shot] = await events();
    expect(shot).toMatchObject({ type: 'fg2', made: 1, team: 'us', player_id: ids.players[0] });
    expect(shot.x).toBeCloseTo(0.5, 5);
    expect(shot.y).toBeCloseTo(3 / 14, 5);
    expect((await getMatch(db, ids.matchId))!.our_score).toBe(2);

    // Asistencia a un toque (dorsal 5 = Bea) y se vuelve a lo normal
    expect(screen.getByText('¿Asistencia?')).toBeTruthy();
    await press(screen.getByLabelText('Asistencia de 5'));
    await waitFor(async () => expect((await events()).map((e) => e.type)).toEqual(['fg2', 'ast']));
    expect((await events())[1].player_id).toBe(ids.players[1]);
    expect(screen.getByText(IDLE_HINT)).toBeTruthy();
  });

  it('el triple lo detecta la app; tocar otro sitio mueve el punto y "Quitar punto" lo quita', async () => {
    await openLive();
    await tapCourt(27, 0.5); // esquina
    expect(screen.getByText('Tiro de 3: ¿quién lo tiró?')).toBeTruthy();
    await tapCourt(19, 7.5); // de frente, fuera de la línea
    expect(screen.getByText('Tiro de 3: ¿quién lo tiró?')).toBeTruthy();
    await tapCourt(24, 7.5); // dentro
    expect(screen.getByText('Tiro de 2: ¿quién lo tiró?')).toBeTruthy();
    await press(screen.getByText('Quitar punto'));
    expect(screen.getByText(IDLE_HINT)).toBeTruthy();
    expect((await events()).length).toBe(0);
  });

  it('Fallado → ¿Rebote? → al elegir se cierra solo ("Rival" o "Fuera")', async () => {
    await openLive();
    await tapCourt(19, 7.5);
    await press(screen.getByLabelText('Jugador 6 Carla'));
    await press(screen.getByText('Fallado'));
    expect(screen.getByText('¿Rebote?')).toBeTruthy();
    await press(screen.getByLabelText('Rebote del rival'));
    await waitFor(async () => expect((await events()).map((e) => [e.type, e.team, e.made])).toEqual([
      ['fg3', 'us', 0],
      ['reb_def', 'them', null],
    ]));
    expect(screen.getByText(IDLE_HINT)).toBeTruthy();

    // Otro fallo, balón fuera: no se apunta rebote
    await tapCourt(24, 7.5);
    await press(screen.getByLabelText('Jugador 6 Carla'));
    await press(screen.getByText('Fallado'));
    await press(screen.getByLabelText('Balón fuera, sin rebote'));
    expect((await events()).length).toBe(3);
    expect(screen.getByText(IDLE_HINT)).toBeTruthy();
  });

  it('rebote propio (ofensivo) tras un fallo nuestro', async () => {
    await openLive();
    await tapCourt(24, 7.5);
    await press(screen.getByLabelText('Jugador 4 Ana'));
    await press(screen.getByText('Fallado'));
    await press(screen.getByLabelText('Rebote de 8'));
    await waitFor(async () => expect((await events())[1]).toMatchObject({ type: 'reb_of', team: 'us', player_id: ids.players[4] }));
  });

  it('tiros libres y otras acciones: jugador → acción (desactivadas hasta elegir jugador)', async () => {
    await openLive();
    await press(screen.getByText('Pérdida'));
    expect((await events()).length).toBe(0);
    await press(screen.getByLabelText('Jugador 4 Ana'));
    await press(screen.getByLabelText('Tiro libre anotado'));
    await waitFor(async () => expect((await events())[0]).toMatchObject({ type: 'ft', made: 1, player_id: ids.players[0] }));
    expect((await getMatch(db, ids.matchId))!.our_score).toBe(1);
  });

  it('deshacer borra la última jugada', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByLabelText('Jugador 4 Ana'));
    await press(screen.getByText('Falta'));
    await waitFor(async () => expect((await events()).length).toBe(1));
    await press(screen.getByLabelText('Deshacer la última jugada'));
    await waitFor(async () => expect((await events()).length).toBe(0));
  });

  it('rival como equipo: tocar su mitad → Anotado (sin elegir jugador)', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await tapCourt(9, 7.5); // su mitad, fuera de su línea de 3
    expect(screen.getByText('Tiro de 3 · CB Rival')).toBeTruthy();
    // Con un tiro del rival, nuestros jugadores no se pueden elegir
    expect(screen.getByLabelText('Jugador 4 Ana')).toBeDisabled();
    await press(screen.getByText('Anotado'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.their_score).toBe(3));
    expect((await events())[0]).toMatchObject({ team: 'them', type: 'fg3', made: 1 });
  });

  it('rival jugador a jugador: pide el dorsal (a un toque los ya usados)', async () => {
    await openLive(TEMPLATE_KEYS.basico, 'jugadores');
    await tapCourt(3, 7.5);
    expect(screen.getByText('Tiro de 2 del rival: ¿qué dorsal?')).toBeTruthy();
    await press(screen.getByText('Otro…'));
    await press(screen.getAllByText('1').at(-1)!);
    await press(screen.getAllByText('2').at(-1)!);
    await press(screen.getByText('Aceptar'));
    await press(screen.getByText('Anotado'));
    await waitFor(async () => expect((await events())[0]).toMatchObject({ team: 'them', opp_number: '12', type: 'fg2' }));
    // El siguiente tiro: el 12 ya sale a un toque
    await tapCourt(3, 7.5);
    await press(screen.getByLabelText('Dorsal 12'));
    await press(screen.getByText('Fallado'));
    await waitFor(async () => expect((await events()).length).toBe(2));
  });

  it('rival solo marcador: su mitad solo suma (sin "Fallado") y hay botón de tiro libre', async () => {
    await openLive(TEMPLATE_KEYS.basico, 'marcador');
    await tapCourt(9, 7.5);
    expect(screen.queryByText('Fallado')).toBeNull();
    await press(screen.getByText('Anotado'));
    await press(screen.getByLabelText('Tiro libre del rival'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.their_score).toBe(4));
  });

  it('⇄ cambiar de lado: la canasta de la derecha pasa a ser la del rival', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByLabelText('Cambiar de lado'));
    await tapCourt(25, 7.5);
    expect(screen.getByText('Tiro de 2 · CB Rival')).toBeTruthy();
    await press(screen.getByText('Quitar punto'));
    await tapCourt(3, 7.5);
    expect(screen.getByText('Tiro de 2: ¿quién lo tiró?')).toBeTruthy();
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

  it('menú → terminar el cuarto → panel de fin de periodo → empezar el 2º cuarto (el campo no deja apuntar mientras)', async () => {
    await openLive(TEMPLATE_KEYS.basico);
    await press(screen.getByLabelText('Menú del partido'));
    await press(screen.getByText(/Terminar 1º cuarto ahora/));
    await screen.findByText('Fin del 1º cuarto');
    await tapCourt(25, 7.5);
    expect(screen.queryByText('Tiro de 2: ¿quién lo tiró?')).toBeNull();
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
    await press(screen.getByText('Finalizar partido'));
    await waitFor(async () => expect((await getMatch(db, ids.matchId))!.status).toBe('finalizado'));
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/partido/[id]', params: { id: ids.matchId } });
  });

  it('solo aparecen los botones de las estadísticas activas (los tiros, siempre en el campo)', async () => {
    await openLive(['tiros']);
    expect(screen.getByLabelText('Tiro libre anotado')).toBeTruthy();
    expect(screen.queryByText('Asist.')).toBeNull();
    expect(screen.queryByText('Pérdida')).toBeNull();
    expect(screen.queryByText('Cambios')).toBeNull(); // sin cambios: se ve toda la convocatoria
    expect(screen.getByLabelText('Jugador 11 Hugo')).toBeTruthy();
    // Sin asistencias ni rebotes, tras el tiro no se pregunta nada
    await tapCourt(25, 7.5);
    await press(screen.getByLabelText('Jugador 4 Ana'));
    await press(screen.getByText('Anotado'));
    expect(screen.queryByText('¿Asistencia?')).toBeNull();
    expect(screen.getByText(IDLE_HINT)).toBeTruthy();
  });

  it('en horizontal (tablet) funciona igual: campo a la izquierda y panel a la derecha', async () => {
    orientation = 'horizontal';
    // Sobre el módulo real (import * crearía una copia y el simulacro no llegaría a la pantalla)
    jest.spyOn(require('react-native'), 'useWindowDimensions').mockReturnValue({ width: 1180, height: 820, scale: 2, fontScale: 1 });
    await openLive();
    await tapCourt(19, 7.5);
    expect(screen.getByText('Tiro de 3: ¿quién lo tiró?')).toBeTruthy();
    await press(screen.getByLabelText('Jugador 4 Ana'));
    await press(screen.getByText('Anotado'));
    await waitFor(async () => expect((await events())[0]).toMatchObject({ type: 'fg3', made: 1 }));
  });
});
