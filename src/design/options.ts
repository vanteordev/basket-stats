/**
 * Opciones de diseño que se van probando con el usuario (ajuste visual, PROYECTO.md §4.3).
 *
 * Cada ASPECTO (colores, letra y formas, transiciones…) tiene varias opciones que se combinan.
 * Durante el desarrollo se eligen con el botón 🎨 de la app (components/dev/DesignSwitcher.tsx);
 * en la app publicada se usa siempre DEFAULT_DESIGN. Para probar algo nuevo: añadir una opción aquí
 * (y su efecto donde toque), sin borrar las anteriores.
 *
 * Este archivo no importa nada de la app (lo usa theme.ts al arrancar).
 */

export type Palette = {
  /** Fondo de la pantalla */
  background: string;
  /** Tarjetas y bloques sobre el fondo */
  surface: string;
  surfacePressed: string;
  border: string;
  /** Relleno suave de botones secundarios, chips… */
  fill: string;
  primary: string;
  /** Texto sobre el color principal */
  primaryText: string;
  text: string;
  textMuted: string;
  ball: string;
  ballSeam: string;
  badgeFill: string;
  danger: string;
  /** Victorias, aciertos, cosas que van bien */
  success: string;
};

type Scheme = 'light' | 'dark';

/** Colores fijos (estéticas 1 y 2) */
const FIXED_PALETTES: Record<'oscuro' | 'claro', { statusBar: 'light' | 'dark'; colors: Palette }> = {
  oscuro: {
    statusBar: 'light',
    colors: {
      background: '#0F1B2D',
      surface: '#182A42',
      surfacePressed: '#22395A',
      border: '#2B4366',
      fill: '#182A42',
      primary: '#F2A65A',
      primaryText: '#1A1206',
      text: '#F4F6FA',
      textMuted: '#9AA8BC',
      ball: '#E8772E',
      ballSeam: '#2A1608',
      badgeFill: '#1E3A5F',
      danger: '#FF6B6B',
      success: '#4CAF50',
    },
  },
  claro: {
    statusBar: 'dark',
    colors: {
      background: '#FFFFFF',
      surface: '#F2F4F8',
      surfacePressed: '#E3E8EF',
      border: '#DCE2EA',
      fill: '#F2F4F8',
      // Naranja algo más intenso que el de la paleta oscura, para que se lea sobre blanco
      primary: '#E8772E',
      primaryText: '#FFFFFF',
      text: '#16233A',
      textMuted: '#5E6B7E',
      ball: '#E8772E',
      ballSeam: '#2A1608',
      badgeFill: '#1E3A5F',
      danger: '#D64545',
      success: '#2E9E4F',
    },
  },
};

/**
 * Colores de Apple (Human Interface Guidelines → Color): fondo agrupado (systemGroupedBackground)
 * con bloques en secondarySystemGroupedBackground, separadores y grises del sistema.
 * Los colores que van como TEXTO se oscurecen un poco donde hace falta para llegar al contraste que
 * pide Apple (4,5:1 en texto normal, 3:1 en negrita).
 */
const APPLE_BASE: Record<Scheme, Omit<Palette, 'primary' | 'primaryText'>> = {
  light: {
    background: '#F2F2F7',
    surface: '#FFFFFF',
    surfacePressed: '#E5E5EA',
    border: '#C6C6C8',
    fill: 'rgba(118,118,128,0.12)',
    text: '#000000',
    textMuted: '#6E6E73',
    ball: '#E8772E',
    ballSeam: '#2A1608',
    badgeFill: '#1E3A5F',
    danger: '#E5302F',
    success: '#248A3D',
  },
  dark: {
    background: '#000000',
    surface: '#1C1C1E',
    surfacePressed: '#2C2C2E',
    border: '#38383A',
    fill: 'rgba(118,118,128,0.24)',
    text: '#FFFFFF',
    textMuted: '#98989F',
    ball: '#E8772E',
    ballSeam: '#2A1608',
    badgeFill: '#1E3A5F',
    danger: '#FF4245',
    success: '#30D158',
  },
};

/**
 * "Pista" (estética 4, propia): blanco roto cálido, tarjetas blancas con sombra suave en vez de
 * bordes, tinta casi negra y un único acento color cuero de balón (oscurecido para leerse: 4,8:1
 * con texto blanco). En oscuro, grafito cálido.
 */
const PISTA: Record<Scheme, Palette> = {
  light: {
    background: '#F6F5F2',
    surface: '#FFFFFF',
    surfacePressed: '#EFEDE8',
    border: '#E3E0D9',
    fill: '#EEECE6',
    primary: '#C84B1A',
    primaryText: '#FFFFFF',
    text: '#1C1E21',
    textMuted: '#686C73',
    ball: '#E8772E',
    ballSeam: '#2A1608',
    badgeFill: '#24324A',
    danger: '#C2362F',
    success: '#2E7D4F',
  },
  dark: {
    background: '#121315',
    surface: '#1D1F22',
    surfacePressed: '#282A2E',
    border: '#2E3136',
    fill: 'rgba(255,255,255,0.08)',
    primary: '#F07A45',
    primaryText: '#1A0D05',
    text: '#F3F2EF',
    textMuted: '#A2A5AA',
    ball: '#E8772E',
    ballSeam: '#2A1608',
    badgeFill: '#24324A',
    danger: '#FF6B5E',
    success: '#4CC27A',
  },
};

/** Color de acento con Apple (claro / oscuro) y el texto que va encima */
const APPLE_ACCENTS: Record<'naranja' | 'azul', Record<Scheme, { primary: string; primaryText: string }>> = {
  naranja: {
    light: { primary: '#D9661F', primaryText: '#FFFFFF' },
    dark: { primary: '#FF9230', primaryText: '#1A1206' },
  },
  azul: {
    light: { primary: '#007AFF', primaryText: '#FFFFFF' },
    dark: { primary: '#0A84FF', primaryText: '#FFFFFF' },
  },
};

// --- Aspectos que se eligen con 🎨 ---------------------------------------------------

export const PALETTE_OPTIONS = {
  oscuro: { label: 'Azul oscuro (original)' },
  claro: { label: 'Blanco' },
  apple: { label: 'Apple: gris muy claro con bloques blancos' },
  pista: { label: 'Pista: blanco cálido y acento cuero' },
};
export const APPEARANCE_OPTIONS = {
  clara: { label: 'Clara' },
  oscura: { label: 'Oscura' },
  auto: { label: 'Automática (según el móvil)' },
};
export const ACCENT_OPTIONS = {
  naranja: { label: 'Naranja baloncesto' },
  azul: { label: 'Azul Apple' },
};
export const UI_OPTIONS = {
  original: { label: 'Original' },
  apple: { label: 'Apple: escala de letra, listas, botones cápsula' },
  pista: { label: 'Pista: espaciosa, tarjetas con sombra suave, sin mayúsculas' },
};
export const LOADING_SCREEN_OPTIONS = {
  balon: { label: 'Balón botando (1,8 s)' },
  corta: { label: 'Corta (0,9 s)' },
  ninguna: { label: 'Sin pantalla de carga (Apple)' },
};
export const LOADING_EXITS = {
  fundido: { label: 'Fundido (original)' },
  lateral: { label: 'Lateral, como pasar una foto' },
};

export type Design = {
  palette: keyof typeof PALETTE_OPTIONS;
  appearance: keyof typeof APPEARANCE_OPTIONS;
  accent: keyof typeof ACCENT_OPTIONS;
  ui: keyof typeof UI_OPTIONS;
  loadingScreen: keyof typeof LOADING_SCREEN_OPTIONS;
  loadingExit: keyof typeof LOADING_EXITS;
};

/** Aspectos que salen en el selector 🎨, en orden. `note`: aclaración bajo el título. */
export const DESIGN_ASPECTS = [
  { key: 'palette', label: 'Colores', options: PALETTE_OPTIONS },
  { key: 'appearance', label: 'Apariencia', note: 'Con los colores Apple y Pista', options: APPEARANCE_OPTIONS },
  { key: 'accent', label: 'Color de acento', note: 'Solo con los colores Apple', options: ACCENT_OPTIONS },
  { key: 'ui', label: 'Letra y formas', options: UI_OPTIONS },
  { key: 'loadingScreen', label: 'Pantalla de carga', options: LOADING_SCREEN_OPTIONS },
  { key: 'loadingExit', label: 'Paso de la carga a «Elige equipo»', options: LOADING_EXITS },
] as const;

/** Estéticas completas, para cambiar de una a otra con un toque */
export const PRESETS: { id: string; label: string; design: Design }[] = [
  {
    id: 'e1',
    label: '1 · Oscuro original',
    design: { palette: 'oscuro', appearance: 'clara', accent: 'naranja', ui: 'original', loadingScreen: 'balon', loadingExit: 'fundido' },
  },
  {
    id: 'e2',
    label: '2 · Blanco',
    design: { palette: 'claro', appearance: 'clara', accent: 'naranja', ui: 'original', loadingScreen: 'balon', loadingExit: 'lateral' },
  },
  {
    id: 'e3',
    label: '3 · Apple',
    design: { palette: 'apple', appearance: 'auto', accent: 'naranja', ui: 'apple', loadingScreen: 'corta', loadingExit: 'lateral' },
  },
  {
    id: 'e4',
    label: '4 · Pista',
    design: { palette: 'pista', appearance: 'auto', accent: 'naranja', ui: 'pista', loadingScreen: 'corta', loadingExit: 'lateral' },
  },
];

/**
 * El diseño elegido: el que lleva la app publicada y el que hay si no se ha tocado el botón 🎨.
 * Desde el 2026-11-25 (sesión 5) es la estética 4 · Pista (el usuario dejó el estilo en manos de Claude).
 */
export const DEFAULT_DESIGN: Design = PRESETS[3].design;

/** Combina lo guardado con el diseño por defecto, ignorando opciones que ya no existan */
export function resolveDesign(saved: unknown): Design {
  const d = { ...DEFAULT_DESIGN };
  if (!saved || typeof saved !== 'object') return d;
  for (const aspect of DESIGN_ASPECTS) {
    const v = (saved as Record<string, unknown>)[aspect.key];
    if (typeof v === 'string' && v in aspect.options) (d as Record<string, string>)[aspect.key] = v;
  }
  return d;
}

/** Colores y estilo de la barra de estado de un diseño (`systemScheme`: apariencia del móvil) */
export function paletteFor(
  design: Design,
  systemScheme: Scheme | null | undefined,
): { colors: Palette; statusBar: 'light' | 'dark'; dark: boolean } {
  if (design.palette === 'oscuro' || design.palette === 'claro') {
    const p = FIXED_PALETTES[design.palette];
    return { ...p, dark: design.palette === 'oscuro' };
  }
  const scheme: Scheme =
    design.appearance === 'oscura' ? 'dark' : design.appearance === 'clara' ? 'light' : systemScheme === 'dark' ? 'dark' : 'light';
  const colors = design.palette === 'pista' ? PISTA[scheme] : { ...APPLE_BASE[scheme], ...APPLE_ACCENTS[design.accent][scheme] };
  return { colors, statusBar: scheme === 'dark' ? 'light' : 'dark', dark: scheme === 'dark' };
}

/** Clave donde se guarda la elección del botón 🎨 (solo desarrollo) */
export const DEV_DESIGN_KEY = 'dev_design';
