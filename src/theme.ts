/**
 * Colores y medidas compartidos por toda la app.
 * PROVISIONAL (fase MVP): el diseño visual definitivo se hará al final.
 * Centralizarlo aquí permite cambiar el aspecto de toda la app desde un único archivo.
 */
export const COLORS = {
  // Paleta CLARA (2026-11-25, sesión 5: fondo blanco pedido por el usuario).
  // La oscura anterior: background #0F1B2D, surface #182A42, surfacePressed #22395A, border #2B4366,
  // primary #F2A65A (texto encima #1A1206), text #F4F6FA, textMuted #9AA8BC, danger #FF6B6B.
  background: '#FFFFFF',
  surface: '#F2F4F8',
  surfacePressed: '#E3E8EF',
  border: '#DCE2EA',
  /** Naranja algo más intenso que el de la paleta oscura, para que se lea sobre blanco */
  primary: '#E8772E',
  primaryText: '#FFFFFF',
  text: '#16233A',
  textMuted: '#5E6B7E',
  ball: '#E8772E',
  ballSeam: '#2A1608',
  badgeFill: '#1E3A5F',
  danger: '#D64545',
  /** Victorias, aciertos, cosas que van bien */
  success: '#2E9E4F',
};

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
