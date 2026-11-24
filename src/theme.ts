/**
 * Colores y medidas compartidos por toda la app.
 * PROVISIONAL (fase MVP): el diseño visual definitivo se hará al final.
 * Centralizarlo aquí permite cambiar el aspecto de toda la app desde un único archivo.
 */
export const COLORS = {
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
