/**
 * Opciones de diseño que se van probando con el usuario (ajuste visual, PROYECTO.md §4.3).
 *
 * Cada ASPECTO (colores, transiciones…) tiene varias opciones. Durante el desarrollo se combinan
 * desde el botón 🎨 de la app (components/dev/DesignSwitcher.tsx); en la app publicada se usa
 * siempre DEFAULT_DESIGN. Para probar algo nuevo: añadir una opción aquí (y su efecto donde toque).
 *
 * Este archivo no importa nada de la app (lo usa theme.ts al arrancar).
 */

export type Palette = {
  background: string;
  surface: string;
  surfacePressed: string;
  border: string;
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

/** Colores de la app */
export const PALETTES = {
  oscuro: {
    label: 'Azul oscuro (original)',
    statusBar: 'light',
    colors: {
      background: '#0F1B2D',
      surface: '#182A42',
      surfacePressed: '#22395A',
      border: '#2B4366',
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
    label: 'Blanco',
    statusBar: 'dark',
    colors: {
      background: '#FFFFFF',
      surface: '#F2F4F8',
      surfacePressed: '#E3E8EF',
      border: '#DCE2EA',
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
} satisfies Record<string, { label: string; statusBar: 'light' | 'dark'; colors: Palette }>;

/** Cómo se pasa de la pantalla de carga a "Elige equipo" */
export const LOADING_EXITS = {
  fundido: { label: 'Fundido (original)' },
  lateral: { label: 'Lateral, como pasar una foto' },
};

export type Design = {
  palette: keyof typeof PALETTES;
  loadingExit: keyof typeof LOADING_EXITS;
};

/** El diseño elegido: el que lleva la app publicada y el que hay si no se ha tocado el botón 🎨 */
export const DEFAULT_DESIGN: Design = { palette: 'claro', loadingExit: 'lateral' };

/** Aspectos que salen en el selector 🎨, en orden */
export const DESIGN_ASPECTS = [
  { key: 'palette', label: 'Colores', options: PALETTES },
  { key: 'loadingExit', label: 'Paso de la carga a «Elige equipo»', options: LOADING_EXITS },
] as const;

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

/** Clave donde se guarda la elección del botón 🎨 (solo desarrollo) */
export const DEV_DESIGN_KEY = 'dev_design';
