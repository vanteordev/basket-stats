/**
 * Configuración común de las pruebas (Jest). Sustituye los módulos NATIVOS (que solo existen en el
 * móvil) por versiones de prueba, para poder dibujar las pantallas en el portátil:
 * - expo-sqlite → la BD de prueba (sql.js) que fija cada test con setTestDb()
 * - expo-router → navegación simulada (se comprueba a dónde se intenta ir)
 * - PDF, compartir, imágenes, iconos, SVG… → versiones mínimas
 * Las pruebas de lógica pura no usan nada de esto.
 */
import type { ReactNode } from 'react';

jest.mock('expo-crypto', () => ({ randomUUID: () => require('crypto').randomUUID() }));

jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => (globalThis as unknown as { __testDb: unknown }).__testDb,
  SQLiteProvider: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: {
      push: jest.fn(),
      replace: jest.fn(),
      back: jest.fn(),
      navigate: jest.fn(),
      dismissAll: jest.fn(),
      dismissTo: jest.fn(),
      canGoBack: () => true,
      canDismiss: () => false,
    },
    useLocalSearchParams: () => (globalThis as unknown as { __testParams?: Record<string, string> }).__testParams ?? {},
    useFocusEffect: (cb: () => void | (() => void)) => React.useEffect(cb, [cb]),
    Stack: { Screen: () => null },
    Redirect: () => null,
  };
});

jest.mock('expo-keep-awake', () => ({ useKeepAwake: () => {} }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('@expo/vector-icons/Ionicons', () => {
  const { Text } = require('react-native');
  const Icon = ({ name }: { name: string }) => <Text>{`[${name}]`}</Text>;
  return Icon;
});

jest.mock('react-native-svg', () => {
  const { Text, View } = require('react-native');
  const C = ({ children }: { children?: ReactNode }) => <View>{children}</View>;
  const T = ({ children }: { children?: ReactNode }) => <Text>{children}</Text>;
  const base = { __esModule: true, default: C, Text: T, TSpan: T };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k as keyof typeof t] : C) });
});

jest.mock('expo-print', () => ({ printToFileAsync: jest.fn(async () => ({ uri: 'file:///cache/informe.pdf', numberOfPages: 1 })) }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => {}) }));
jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn(async () => 'file:///cache/resultado.png') }));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true })),
}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: { manipulate: jest.fn() }, SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    exists = true;
    constructor(...parts: unknown[]) {
      this.uri = parts.map(String).join('/');
    }
    async base64() {
      return 'QkFTRTY0';
    }
    async copy() {}
    delete() {}
  }
  class Directory extends File {
    create() {}
  }
  return { File, Directory, Paths: { document: 'file:///docs', cache: 'file:///cache' } };
});
