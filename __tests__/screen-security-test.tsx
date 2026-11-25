/**
 * Pruebas de PANTALLAS de la copia de seguridad y del bloqueo (funcionalidades 10 y 11), con la BD
 * real, el llavero y los archivos simulados:
 * - Copia de seguridad: crear y compartir; restaurar (resumen, confirmar, sustituir); aviso en Inicio.
 * - Bloqueo: activar con PIN, pantalla de bloqueo al abrir, fallos y espera, Face ID/huella, PIN
 *   olvidado (con el código del móvil o borrando los datos), volver del segundo plano, cambiar y quitar.
 */
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert, AppState, Text, type AlertButton, type AppStateStatus } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Sharing from 'expo-sharing';
import { createTestDb, type TestDb } from '../test-utils/sqlite';
import { seedTeam } from '../test-utils/fixtures';
import { renderScreen, resetNativeMocks, setTestDb, setTestParams, testFiles } from '../test-utils/screen';
import { deleteAllData, getSetting, listTeams } from '@/db/teams';
import { createBackupFile } from '@/lib/backup/files';
import { resetLockPause, withLockPaused } from '@/lib/lock/pause';
import { checkPin, loadLockConfig, saveLockOptions, savePin } from '@/lib/lock/store';
import CopiaSeguridad from '@/app/copia-seguridad';
import Restaurar from '@/app/restaurar';
import Inicio from '@/app/(tabs)/inicio';
import Bloqueo from '@/app/bloqueo';
import Pin from '@/app/pin';

const router = jest.requireMock<{ router: Record<string, jest.Mock> }>('expo-router').router;
let db: TestDb;
let alertSpy: jest.SpyInstance;
let appStateHandlers: ((s: AppStateStatus) => void)[];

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
/** Escribe el PIN en el teclado (y espera el instante que tarda en comprobarlo) */
const typePin = async (pin: string) => {
  // Si hay dos teclados (pantalla del PIN + bloqueo encima), el de encima es el último
  for (const d of pin) await press(screen.getAllByLabelText(d).at(-1)!);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 200));
  });
};
/** Pulsa un botón del último aviso (Alert) */
const pressAlertButton = async (text: string) => {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as AlertButton[];
  await act(async () => {
    await buttons.find((b) => b.text === text)!.onPress!();
  });
};
const setAppState = async (s: AppStateStatus) => {
  await act(async () => {
    appStateHandlers.forEach((h) => h(s));
  });
};

beforeEach(async () => {
  jest.clearAllMocks();
  resetNativeMocks();
  resetLockPause();
  db = await createTestDb();
  setTestDb(db);
  setTestParams({});
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  appStateHandlers = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    appStateHandlers.push(handler as (s: AppStateStatus) => void);
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

// --- Copia de seguridad --------------------------------------------------------

describe('Copia de seguridad (pantalla)', () => {
  it('"Crear copia ahora" genera el archivo, abre Compartir y muestra la fecha', async () => {
    await seedTeam(db);
    await renderScreen(<CopiaSeguridad />);
    expect(await screen.findByText('Nunca')).toBeTruthy();
    await press(screen.getByText('☁️  Crear copia ahora'));
    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledTimes(1));
    expect((Sharing.shareAsync as jest.Mock).mock.calls[0][0]).toMatch(/BasketStats-copia-.*\.basketstats$/);
    await waitFor(() => expect(screen.queryByText('Nunca')).toBeNull());
    expect(await getSetting(db, 'last_backup_at')).not.toBeNull();
  });

  it('explica cómo comprobar la copia automática del sistema', async () => {
    await renderScreen(<CopiaSeguridad />);
    await press(await screen.findByText('Cómo comprobar que está activada'));
    expect(screen.getByText(/«Copia en iCloud»/)).toBeTruthy();
  });
});

describe('Restaurar copia (pantalla)', () => {
  async function backupOfCbPruebas() {
    await seedTeam(db, 'CB Pruebas');
    const { uri } = await createBackupFile(db, new Date('2026-11-20T10:00:00Z'));
    await deleteAllData(db);
    return uri;
  }

  it('elegir el archivo enseña lo que contiene; al confirmar sustituye los datos y vuelve al inicio', async () => {
    const uri = await backupOfCbPruebas();
    await seedTeam(db, 'CD Otro'); // lo que hay ahora en el móvil
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({ canceled: false, assets: [{ uri, name: 'c.basketstats' }] });

    await renderScreen(<Restaurar />);
    expect(await screen.findByText(/Ya tienes 1 equipo en este móvil/)).toBeTruthy();
    await press(screen.getByText('📂  Elegir archivo de copia'));
    expect(await screen.findByText('Copia del 20/11/2026')).toBeTruthy();
    expect(screen.getByText('CB Pruebas')).toBeTruthy();
    expect(screen.getByText(/8 jugadores/)).toBeTruthy();

    // Como ya hay datos, hay que escribir RESTAURAR
    await press(screen.getByText('Restaurar estos datos'));
    await type(screen.getByPlaceholderText('RESTAURAR'), 'restaurar');
    await press(screen.getByText('Restaurar'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect((await listTeams(db)).map((t) => t.name)).toEqual(['CB Pruebas']);
    expect(alertSpy).toHaveBeenCalledWith('Copia restaurada', expect.any(String));
  });

  it('en un móvil vacío (primer uso) restaura sin pedir confirmación', async () => {
    const uri = await backupOfCbPruebas();
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({ canceled: false, assets: [{ uri, name: 'c.basketstats' }] });
    await renderScreen(<Restaurar />);
    await press(await screen.findByText('📂  Elegir archivo de copia'));
    await press(await screen.findByText('Restaurar estos datos'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(await listTeams(db)).toHaveLength(1);
  });

  it('un archivo que no es una copia se explica y no se toca nada', async () => {
    await seedTeam(db, 'CD Otro');
    testFiles().set('file:///cache/foto.jpg', 'xx');
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///cache/foto.jpg', name: 'foto.jpg' }],
    });
    await renderScreen(<Restaurar />);
    await press(await screen.findByText('📂  Elegir archivo de copia'));
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('No es una copia de Basket Stats', expect.any(String)));
    expect((await listTeams(db)).map((t) => t.name)).toEqual(['CD Otro']);
  });
});

describe('Aviso de copia en Inicio', () => {
  it('a los 15 días sin copia avisa; "Ahora no" lo oculta y "Hacer copia" lleva a la pantalla', async () => {
    const { teamId } = await seedTeam(db);
    await db.runAsync('UPDATE teams SET created_at = ? WHERE id = ?', [new Date(Date.now() - 20 * 86_400_000).toISOString(), teamId]);
    await renderScreen(<Inicio />);
    expect(await screen.findByText(/Llevas 20 días sin hacer ninguna copia/)).toBeTruthy();
    await press(screen.getByText('Hacer copia'));
    expect(router.push).toHaveBeenCalledWith('/copia-seguridad');
    await press(screen.getByText('Ahora no'));
    expect(screen.queryByText(/Llevas 20 días/)).toBeNull();
    expect(await getSetting(db, 'backup_snooze_until')).not.toBeNull();
  });

  it('con una copia reciente no avisa', async () => {
    await seedTeam(db);
    await renderScreen(<Inicio />);
    expect(await screen.findByText('🏀  Nuevo partido')).toBeTruthy();
    expect(screen.queryByText(/copia de seguridad/)).toBeNull();
  });
});

// --- Bloqueo -------------------------------------------------------------------

describe('Activar el bloqueo', () => {
  it('el interruptor lleva a crear el PIN', async () => {
    await renderScreen(<Bloqueo />);
    await act(async () => {
      fireEvent(await screen.findByRole('switch', { name: 'Bloquear la app' }), 'valueChange', true);
    });
    expect(router.push).toHaveBeenCalledWith({ pathname: '/pin', params: { modo: 'crear' } });
  });

  it('crear PIN: escribirlo dos veces lo guarda y activa el bloqueo', async () => {
    setTestParams({ modo: 'crear' });
    await renderScreen(<Pin />);
    expect(await screen.findByText('Crea un PIN de 4 cifras')).toBeTruthy();
    await typePin('2468');
    expect(screen.getByText('Repite el PIN')).toBeTruthy();
    await typePin('2468');
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Bloqueo activado', expect.any(String), expect.any(Array)));
    expect((await loadLockConfig(db)).enabled).toBe(true);
    expect(await checkPin('2468')).toBe(true);
  });

  it('si no coinciden, vuelve a empezar y no guarda nada', async () => {
    setTestParams({ modo: 'crear' });
    await renderScreen(<Pin />);
    await typePin('2468');
    await typePin('1111');
    expect(await screen.findByText('Los PIN no coinciden. Vuelve a empezar.')).toBeTruthy();
    expect(screen.getByText('Crea un PIN de 4 cifras')).toBeTruthy();
    expect((await loadLockConfig(db)).enabled).toBe(false);
  });

  it('cambiar el PIN pide el actual', async () => {
    await savePin(db, '2468');
    setTestParams({ modo: 'cambiar' });
    await renderScreen(<Pin />);
    await screen.findByText('Introduce tu PIN'); // primero, desbloquear la app
    await typePin('2468');
    expect(await screen.findByText('Introduce tu PIN actual')).toBeTruthy();
    await typePin('0000');
    expect(await screen.findByText('PIN incorrecto.')).toBeTruthy();
    await typePin('2468');
    expect(screen.getByText('Escribe el PIN nuevo')).toBeTruthy();
    await typePin('1357');
    await typePin('1357');
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('PIN cambiado', expect.any(String), expect.any(Array)));
    expect(await checkPin('1357')).toBe(true);
  });

  it('quitar el bloqueo pide el PIN actual', async () => {
    await savePin(db, '2468');
    setTestParams({ modo: 'desactivar' });
    await renderScreen(<Pin />);
    // Al abrir con PIN, primero sale la pantalla de bloqueo: se desbloquea
    await screen.findByText('Introduce tu PIN');
    await typePin('2468');
    expect(await screen.findByText('Introduce tu PIN actual')).toBeTruthy();
    await typePin('2468');
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Bloqueo desactivado', expect.any(String), expect.any(Array)));
    expect((await loadLockConfig(db)).enabled).toBe(false);
  });
});

describe('Pantalla de bloqueo', () => {
  const content = <Text>Contenido de la app</Text>;

  it('sin PIN, la app se ve directamente', async () => {
    await renderScreen(content);
    expect(await screen.findByText('Contenido de la app')).toBeTruthy();
    expect(screen.queryByText('Introduce tu PIN')).toBeNull();
  });

  it('con PIN, tapa la app hasta escribirlo bien', async () => {
    await savePin(db, '2468');
    await renderScreen(content);
    expect(await screen.findByText('Introduce tu PIN')).toBeTruthy();
    await typePin('1111');
    expect(await screen.findByText('PIN incorrecto. Te quedan 4 intentos.')).toBeTruthy();
    await typePin('2468');
    await waitFor(() => expect(screen.queryByText('Introduce tu PIN')).toBeNull());
    expect(screen.getByText('Contenido de la app')).toBeTruthy();
  });

  it('5 fallos: hay que esperar y el teclado no responde', async () => {
    await savePin(db, '2468');
    await renderScreen(content);
    await screen.findByText('Introduce tu PIN');
    for (let i = 0; i < 5; i++) await typePin('1111');
    expect(await screen.findByText(/Demasiados intentos\. Vuelve a probar en 30 s/)).toBeTruthy();
    await typePin('2468'); // aunque sea el bueno, ahora no vale
    expect(screen.getByText('Introduce tu PIN')).toBeTruthy();
  });

  it('con Face ID / huella activado se desbloquea sin escribir', async () => {
    await savePin(db, '2468');
    await saveLockOptions({ biometrics: true, afterMin: 0 });
    await renderScreen(content);
    await waitFor(() => expect(LocalAuthentication.authenticateAsync).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText('Introduce tu PIN')).toBeNull());
  });

  it('si Face ID / huella falla, se puede escribir el PIN', async () => {
    (LocalAuthentication.authenticateAsync as jest.Mock).mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    await savePin(db, '2468');
    await saveLockOptions({ biometrics: true, afterMin: 0 });
    await renderScreen(content);
    expect(await screen.findByLabelText('Usar huella')).toBeTruthy();
    expect(screen.getByText('Introduce tu PIN')).toBeTruthy();
    await typePin('2468');
    await waitFor(() => expect(screen.queryByText('Introduce tu PIN')).toBeNull());
  });

  it('PIN olvidado: con el código del móvil se entra y se crea un PIN nuevo', async () => {
    await savePin(db, '2468');
    await renderScreen(content);
    await press(await screen.findByText('¿Has olvidado el PIN?'));
    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    await pressAlertButton('Usar el código del móvil');
    expect(LocalAuthentication.authenticateAsync).toHaveBeenCalledWith(expect.objectContaining({ disableDeviceFallback: false }));
    expect(await screen.findByText('Crea un PIN nuevo')).toBeTruthy();
    await typePin('9753');
    await typePin('9753');
    await waitFor(() => expect(screen.queryByText('Repite el PIN nuevo')).toBeNull());
    expect(await checkPin('9753')).toBe(true);
    expect(screen.getByText('Contenido de la app')).toBeTruthy();
  });

  it('PIN olvidado en un móvil sin código de bloqueo: solo se puede borrar todo', async () => {
    (LocalAuthentication.getEnrolledLevelAsync as jest.Mock).mockResolvedValueOnce(0);
    await seedTeam(db);
    await savePin(db, '2468');
    await renderScreen(content);
    await press(await screen.findByText('¿Has olvidado el PIN?'));
    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    await pressAlertButton('Borrar todos los datos');
    await type(screen.getByPlaceholderText('BORRAR'), 'BORRAR');
    await press(screen.getByText('Borrar todo'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/empezar'));
    expect(await listTeams(db)).toHaveLength(0);
    expect((await loadLockConfig(db)).enabled).toBe(false);
  });

  it('al volver a la app se vuelve a pedir el PIN ("Al salir")', async () => {
    await savePin(db, '2468');
    await renderScreen(content);
    await screen.findByText('Introduce tu PIN');
    await typePin('2468');
    await waitFor(() => expect(screen.queryByText('Introduce tu PIN')).toBeNull());
    await setAppState('background');
    await setAppState('active');
    expect(await screen.findByText('Introduce tu PIN')).toBeTruthy();
  });

  it('con "5 min", una salida corta no bloquea y una larga sí', async () => {
    await savePin(db, '2468');
    await saveLockOptions({ biometrics: false, afterMin: 5 });
    await renderScreen(content);
    await screen.findByText('Introduce tu PIN');
    await typePin('2468');
    await waitFor(() => expect(screen.queryByText('Introduce tu PIN')).toBeNull());

    await setAppState('background');
    await setAppState('active');
    expect(screen.queryByText('Introduce tu PIN')).toBeNull();

    const realNow = Date.now();
    await setAppState('background');
    jest.spyOn(Date, 'now').mockReturnValue(realNow + 6 * 60_000);
    await setAppState('active');
    expect(await screen.findByText('Introduce tu PIN')).toBeTruthy();
  });

  it('hacer una foto o compartir (sale un momento de la app) no bloquea', async () => {
    await savePin(db, '2468');
    await renderScreen(content);
    await screen.findByText('Introduce tu PIN');
    await typePin('2468');
    await waitFor(() => expect(screen.queryByText('Introduce tu PIN')).toBeNull());
    await withLockPaused(async () => {
      await setAppState('background');
    });
    await setAppState('active');
    expect(screen.queryByText('Introduce tu PIN')).toBeNull();
  });

  it('"Bloquear ahora" en Ajustes → Bloqueo', async () => {
    await savePin(db, '2468');
    await renderScreen(<Bloqueo />);
    await screen.findByText('Introduce tu PIN');
    await typePin('2468');
    await press(await screen.findByText('Bloquear ahora'));
    expect(await screen.findByText('Introduce tu PIN')).toBeTruthy();
  });
});
