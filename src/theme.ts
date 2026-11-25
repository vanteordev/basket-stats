/**
 * Colores, medidas y estilos compartidos por toda la app.
 *
 * Todo sale del DISEÑO elegido (src/design/options.ts). Durante el desarrollo se puede cambiar con
 * el botón 🎨 de la app: se guarda y la app se reinicia, porque los estilos se calculan al arrancar.
 * En la app publicada se usa siempre DEFAULT_DESIGN.
 *
 * Los estilos de las pantallas se crean con createStyles() (en vez de StyleSheet.create): con
 * "Letra y formas: Apple" o "Pista" ajusta solos tamaños y pesos de letra a su escala y quita los
 * bordes de las tarjetas (Pista, además, sin MAYÚSCULAS espaciadas). Con "Original" no cambia nada.
 */
import { Appearance, StyleSheet } from 'react-native';
import { Storage } from 'expo-sqlite/kv-store';
import { DEFAULT_DESIGN, DEV_DESIGN_KEY, paletteFor, resolveDesign, type Design, type Palette } from '@/design/options';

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

const palette = paletteFor(DESIGN, Appearance.getColorScheme());

export const COLORS: Palette = { ...palette.colors };

/** Texto de la barra de estado (hora, batería): claro sobre fondo oscuro y al revés */
export const STATUS_BAR_STYLE = palette.statusBar;

/** ¿Apariencia oscura? */
export const IS_DARK = palette.dark;

/** Letra y formas: original, Apple o Pista */
export const UI = DESIGN.ui;
export const APPLE_UI = UI === 'apple';
export const PISTA_UI = UI === 'pista';
/** Apple y Pista comparten lo básico: sin bordes, botones rellenos, chips grises, atrás sin texto */
export const MODERN = UI !== 'original';

export const SPACING = APPLE_UI
  ? // Apple: márgenes de 16–20 pt
    { xs: 4, sm: 8, md: 16, lg: 20, xl: 32 }
  : PISTA_UI
    ? // Pista: más aire entre bloques
      { xs: 4, sm: 8, md: 16, lg: 24, xl: 36 }
    : { xs: 4, sm: 8, md: 16, lg: 24, xl: 40 };

export const RADIUS = APPLE_UI ? { md: 10, lg: 16, pill: 999 } : PISTA_UI ? { md: 14, lg: 20, pill: 999 } : { md: 12, lg: 20, pill: 999 };

/** Un color con transparencia (para fondos teñidos). Acepta #RRGGBB; otros formatos se devuelven igual. */
export function tint(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Sombra suave de las tarjetas con Pista (en oscuro no se ve: no se pone) */
export const CARD_SHADOW =
  PISTA_UI && !IS_DARK
    ? { shadowColor: '#1C1E21', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 }
    : {};

/**
 * Escala de letra de Apple (HIG → Typography, tamaño "Large" por defecto): tamaño / interlineado / peso.
 * Para usar en componentes nuevos: `...TYPE.body`.
 */
export const TYPE = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption1: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  caption2: { fontSize: 11, lineHeight: 13, fontWeight: '400' },
} as const;

/** Tamaños de la escala de Apple (las cifras grandes de marcadores, etc., no se tocan) */
const APPLE_SIZES = [11, 12, 13, 15, 16, 17, 20, 22, 28, 34];
const SNAP_MAX = 30;

/** Ajusta un estilo a la "Letra y formas: Apple" (ver createStyles) */
export function appleStyle<T extends Record<string, unknown>>(s: T): T {
  const out: Record<string, unknown> = { ...s };
  // Apple: pesos Regular, Medium, Semibold o Bold; nada de Heavy/Black
  if (out.fontWeight === '800' || out.fontWeight === '900') out.fontWeight = '700';
  const size = out.fontSize;
  if (typeof size === 'number' && size <= SNAP_MAX) {
    const snapped = size < 11 ? 11 : APPLE_SIZES.reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a));
    out.fontSize = snapped;
    if (typeof out.lineHeight === 'number') out.lineHeight = Math.round((out.lineHeight * snapped) / size);
  }
  // Tarjetas sin borde: en Apple los bloques se separan por el color del fondo
  if (isCard(out)) out.borderWidth = 0;
  return out as T;
}

/** Escala de Pista: pocas medidas y bien separadas */
const PISTA_SIZES = [11, 12, 13, 15, 17, 20, 24, 28];

/** Ajusta un estilo a "Letra y formas: Pista" (ver createStyles) */
export function pistaStyle<T extends Record<string, unknown>>(s: T): T {
  const out: Record<string, unknown> = { ...s };
  if (out.fontWeight === '800' || out.fontWeight === '900') out.fontWeight = '700';
  const size = out.fontSize;
  if (typeof size === 'number' && size <= SNAP_MAX) {
    const snapped = size < 11 ? 11 : PISTA_SIZES.reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a));
    out.fontSize = snapped;
    if (typeof out.lineHeight === 'number') out.lineHeight = Math.round((out.lineHeight * snapped) / size);
  }
  // Sin MAYÚSCULAS espaciadas: los títulos de sección van en minúscula normal
  if (out.textTransform === 'uppercase') {
    out.textTransform = 'none';
    if (typeof out.letterSpacing === 'number') out.letterSpacing = 0;
  }
  // Tarjetas (fondo de tarjeta con borde fino): sin borde y con sombra suave
  if (isCard(out)) {
    out.borderWidth = 0;
    Object.assign(out, CARD_SHADOW);
  }
  return out as T;
}

/** ¿Es una tarjeta? (fondo de tarjeta con borde fino; los botones llevan borde más grueso) */
function isCard(s: Record<string, unknown>) {
  return s.backgroundColor === COLORS.surface && s.borderColor === COLORS.border && typeof s.borderWidth === 'number' && s.borderWidth > 0 && s.borderWidth <= 1.5;
}

/** Igual que StyleSheet.create, pero respetando el diseño elegido (ver arriba) */
type StylesInput = Parameters<typeof StyleSheet.create>[0];

export function createStyles<S extends StylesInput>(styles: S & StylesInput): Readonly<S> {
  const adjust = APPLE_UI ? appleStyle : PISTA_UI ? pistaStyle : null;
  if (!adjust) return StyleSheet.create(styles);
  const adjusted: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(styles)) adjusted[k] = adjust(v as Record<string, unknown>);
  return StyleSheet.create(adjusted as S & StylesInput);
}

/** Opciones de cabecera comunes para las pantallas que muestran barra superior con "atrás" */
export const HEADER_OPTIONS = {
  headerShown: true,
  headerStyle: { backgroundColor: COLORS.background },
  headerTintColor: APPLE_UI ? COLORS.primary : COLORS.text,
  headerTitleStyle: { color: COLORS.text, fontWeight: MODERN ? '600' : 'bold' },
  headerShadowVisible: false,
  // Apple: botón "atrás" estándar (flecha), sin texto
  headerBackButtonDisplayMode: MODERN ? 'minimal' : 'default',
  animation: 'default',
} as const;

/** Ancho máximo del contenido en tablets, para que no quede estirado */
export const MAX_CONTENT_WIDTH = 560;
