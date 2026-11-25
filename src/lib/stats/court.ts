/**
 * Geometría de media cancha FIBA (15 m de ancho × 14 m de largo) para el mapa de tiro.
 * Coordenadas normalizadas: x 0–1 de banda a banda, y 0–1 desde la línea de fondo hacia el centro.
 * Lógica pura → __tests__/court-test.ts.
 */

export const COURT = {
  width: 15,
  length: 14,
  basket: { x: 7.5, y: 1.575 },
  threeRadius: 6.75,
  /** Distancia de la línea de 3 de la esquina a la banda */
  cornerOffset: 0.9,
  paintWidth: 4.9,
  paintLength: 5.8,
  ftCircleRadius: 1.8,
  centerCircleRadius: 1.8,
};

/** Altura (desde el fondo) donde la recta de la esquina se une al arco: ≈ 2,99 m */
export const CORNER_TOP = COURT.basket.y + Math.sqrt(COURT.threeRadius ** 2 - (COURT.basket.x - COURT.cornerOffset) ** 2);

export type Zone = 'pintura' | 'media' | 'triple_esquina' | 'triple_frontal';

export const ZONE_LABELS: Record<Zone, string> = {
  pintura: 'Pintura',
  media: 'Media distancia',
  triple_esquina: 'Triple esquina',
  triple_frontal: 'Triple frontal',
};

const toMeters = (x: number, y: number) => ({ mx: x * COURT.width, my: y * COURT.length });

/** ¿Está la posición fuera de la línea de 3? */
export function isThree(x: number, y: number): boolean {
  const { mx, my } = toMeters(x, y);
  if (my <= CORNER_TOP) return mx <= COURT.cornerOffset || mx >= COURT.width - COURT.cornerOffset;
  return Math.hypot(mx - COURT.basket.x, my - COURT.basket.y) >= COURT.threeRadius;
}

/** Zona de tiro de una posición */
export function zoneOf(x: number, y: number): Zone {
  const { mx, my } = toMeters(x, y);
  if (isThree(x, y)) return my <= CORNER_TOP ? 'triple_esquina' : 'triple_frontal';
  const inPaint = Math.abs(mx - COURT.basket.x) <= COURT.paintWidth / 2 && my <= COURT.paintLength;
  return inPaint ? 'pintura' : 'media';
}

export type ZoneStats = Record<Zone, { made: number; attempts: number }>;

/** Tiros anotados/intentados por zona */
export function shotsByZone(shots: readonly { x: number; y: number; made: boolean }[]): ZoneStats {
  const r: ZoneStats = {
    pintura: { made: 0, attempts: 0 },
    media: { made: 0, attempts: 0 },
    triple_esquina: { made: 0, attempts: 0 },
    triple_frontal: { made: 0, attempts: 0 },
  };
  for (const s of shots) {
    const z = r[zoneOf(s.x, s.y)];
    z.attempts++;
    if (s.made) z.made++;
  }
  return r;
}

/** Limita una coordenada a la cancha (0–1) */
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
