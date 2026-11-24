/** Paleta de colores de equipación para elegir el color principal del equipo. */
export const TEAM_COLORS = [
  { hex: '#D32F2F', name: 'Rojo' },
  { hex: '#7B1E2B', name: 'Granate' },
  { hex: '#F57C00', name: 'Naranja' },
  { hex: '#FBC02D', name: 'Amarillo' },
  { hex: '#388E3C', name: 'Verde' },
  { hex: '#1B5E20', name: 'Verde oscuro' },
  { hex: '#42A5F5', name: 'Celeste' },
  { hex: '#1565C0', name: 'Azul' },
  { hex: '#0D2240', name: 'Azul marino' },
  { hex: '#6A1B9A', name: 'Morado' },
  { hex: '#212121', name: 'Negro' },
  { hex: '#F5F5F5', name: 'Blanco' },
] as const;

export const DEFAULT_TEAM_COLOR = '#1565C0';

/** Devuelve blanco o casi negro según qué se lea mejor encima del color dado. */
export function readableTextColor(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  // Luminancia relativa aproximada
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.6 ? '#1A1A1A' : '#FFFFFF';
}
