/**
 * Configuración común de las pruebas (Jest). Sustituye los módulos NATIVOS (que solo existen en el
 * móvil) por versiones de prueba, para poder dibujar las pantallas en el portátil:
 * - expo-sqlite → la BD de prueba (sql.js) que fija cada test con setTestDb()
 * - expo-router → navegación simulada (se comprueba a dónde se intenta ir)
 * - PDF, compartir, imágenes, iconos, SVG… → versiones mínimas
 * - llavero (PIN), Face ID/huella y archivos → versiones en memoria
 * Las pruebas de lógica pura no usan nada de esto.
 */
import type { ReactNode } from 'react';

jest.mock('expo-crypto', () => ({
  randomUUID: () => require('crypto').randomUUID(),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_alg: string, data: string) => require('crypto').createHash('sha256').update(data).digest('hex'),
}));

// Llavero cifrado del móvil → un Map en memoria (globalThis.__secureStore; se vacía con resetNativeMocks())
jest.mock('expo-secure-store', () => {
  const g = globalThis as unknown as { __secureStore?: Map<string, string> };
  const store = () => (g.__secureStore ??= new Map());
  return {
    WHEN_UNLOCKED: 0,
    getItemAsync: jest.fn(async (k: string) => store().get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => {
      store().set(k, v);
    }),
    deleteItemAsync: jest.fn(async (k: string) => {
      store().delete(k);
    }),
  };
});

// Face ID / huella: por defecto hay huella configurada y se acepta
jest.mock('expo-local-authentication', () => ({
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  hasHardwareAsync: jest.fn(async () => true),
  isEnrolledAsync: jest.fn(async () => true),
  supportedAuthenticationTypesAsync: jest.fn(async () => [1]),
  getEnrolledLevelAsync: jest.fn(async () => 3),
  authenticateAsync: jest.fn(async () => ({ success: true })),
}));

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn(async () => ({ canceled: true, assets: null })) }));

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

// Almacén clave/valor síncrono (diseño elegido con el botón 🎨): vacío en las pruebas
// TEST_DESIGN='{"palette":"apple",...}' npx jest → pasa todas las pruebas con otro diseño
jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => process.env.TEST_DESIGN ?? null, setItemSync: () => {} } }));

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
// Sistema de archivos → en memoria (globalThis.__files: ruta → contenido). Un archivo que no está
// en memoria "no existe", pero base64() devuelve un contenido fijo (para los PDF de las pruebas).
jest.mock('expo-file-system', () => {
  const g = globalThis as unknown as { __files?: Map<string, string> };
  const files = () => (g.__files ??= new Map());
  const join = (parts: unknown[]) =>
    parts
      .map((p) => (typeof p === 'string' ? p : (p as { uri: string }).uri))
      .map((p, i) => (i === 0 ? p.replace(/\/+$/, '') : p.replace(/^\/+|\/+$/g, '')))
      .join('/');
  class File {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get exists() {
      return files().has(this.uri);
    }
    async base64() {
      return files().get(this.uri) ?? 'QkFTRTY0';
    }
    async text() {
      const v = files().get(this.uri);
      if (v == null) throw new Error(`No existe ${this.uri}`);
      return v;
    }
    async write(content: string) {
      files().set(this.uri, content);
    }
    create() {
      if (!files().has(this.uri)) files().set(this.uri, '');
    }
    async copy(dest: File) {
      files().set(dest.uri, files().get(this.uri) ?? 'QkFTRTY0');
    }
    delete() {
      files().delete(this.uri);
    }
  }
  class Directory {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get exists() {
      return [...files().keys()].some((k) => k.startsWith(`${this.uri}/`));
    }
    create() {}
    delete() {
      for (const k of [...files().keys()]) if (k.startsWith(`${this.uri}/`)) files().delete(k);
    }
  }
  return { File, Directory, Paths: { document: new Directory('file:///docs'), cache: new Directory('file:///cache') } };
});
