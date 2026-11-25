/**
 * Colores y medidas compartidos por toda la app.
 *
 * Los colores salen del DISEÑO elegido (src/design/options.ts). Durante el desarrollo se puede
 * cambiar con el botón 🎨 de la app: se guarda y la app se reinicia, porque los estilos se
 * calculan al arrancar. En la app publicada se usa siempre DEFAULT_DESIGN.
 */
import { Storage } from 'expo-sqlite/kv-store';
import { DEFAULT_DESIGN, DEV_DESIGN_KEY, PALETTES, resolveDesign, type Design, type Palette } from '@/design/options';

function loadDesign(): Design {
  if (!__DEV__) return DEFAULT_DESIGN;
  try {
    const raw = Storage.getItemSync(DEV_DESIGN_KEY);
    return resolveDesign(raw ? JSON.parse(raw) : null);
  } catch {
    return DEFAULT_DESIGN;
  }
}

/** Diseño con el que ha arrancado la app */
export const DESIGN: Design = loadDesign();

export const COLORS: Palette = { ...PALETTES[DESIGN.palette].colors };

/** Texto de la barra de estado (hora, batería): claro sobre fondo oscuro y al revés */
export const STATUS_BAR_STYLE = PALETTES[DESIGN.palette].statusBar;

/** Opciones de cabecera comunes para las pantallas que muestran barra superior con "atrás" */
export const HEADER_OPTIONS = {
  headerShown: true,
  headerStyle: { backgroundColor: COLORS.background },
  headerTintColor: COLORS.text,
  headerShadowVisible: false,
  animation: 'default',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
};

export const RADIUS = {
  md: 12,
  lg: 20,
  pill: 999,
};

/** Ancho máximo del contenido en tablets, para que no quede estirado */
export const MAX_CONTENT_WIDTH = 560;
