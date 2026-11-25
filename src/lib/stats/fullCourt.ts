/**
 * Campo COMPLETO FIBA (28 × 15 m) del partido en directo. Lógica pura → __tests__/full-court-test.ts.
 *
 * Coordenadas del campo (metros):
 *   l: a lo largo, de 0 (fondo A) a 28 (fondo B)
 *   a: a lo ancho, de 0 a 15; a = 0 es la banda de la IZQUIERDA mirando hacia el fondo B.
 * Los tiros se GUARDAN como siempre: en media cancha, respecto a la canasta atacada
 * (x 0–1 de banda a banda, mirando a la canasta de izquierda a derecha; y 0–1 desde el fondo hasta el
 * centro). Así sirven los mapas de tiro, las zonas y los tiros ya guardados (src/lib/stats/court.ts).
 *
 * Dibujo: horizontal (fondo A a la izquierda, B a la derecha) o vertical (B arriba, A abajo).
 * El ancho del campo se dibuja un 10 % más ancho de lo real (WIDEN) para acertar mejor en el
 * triple de la esquina; el 2 / 3 se calcula siempre con las medidas reales.
 */
import { isThree } from './court';

export const FULL = { length: 28, width: 15, half: 14 };
/** El ancho se dibuja un 10 % mayor (apenas se nota y la esquina es más fácil de tocar) */
export const WIDEN = 1.1;
/** Margen fuera de las líneas (m), para que se pueda tocar un tiro pegado a la línea */
export const MARGIN = 1;

export type End = 'A' | 'B';
export type CourtOrientation = 'horizontal' | 'vertical';

/** Tamaño del dibujo en metros (ya con el margen y el ensanche), en horizontal */
export const DRAW = { w: FULL.length + 2 * MARGIN, h: FULL.width * WIDEN + 2 * MARGIN };

/** Proporción ancho/alto del dibujo según la orientación */
export const aspectOf = (o: CourtOrientation) => (o === 'horizontal' ? DRAW.w / DRAW.h : DRAW.h / DRAW.w);

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Toque en pantalla (px dentro del dibujo de tamaño w×h) → metros del campo (limitado a las líneas) */
export function screenToCourt(px: number, py: number, w: number, h: number, o: CourtOrientation): { l: number; a: number } {
  // A coordenadas del dibujo horizontal, en metros
  let X: number;
  let Y: number;
  if (o === 'horizontal') {
    X = (px / w) * DRAW.w;
    Y = (py / h) * DRAW.h;
  } else {
    // Vertical = horizontal girado 90° a la izquierda: (X, Y) → (Y, DRAW.w − X)
    X = DRAW.w - (py / h) * DRAW.w;
    Y = (px / w) * DRAW.h;
  }
  return { l: clamp(X - MARGIN, 0, FULL.length), a: clamp((Y - MARGIN) / WIDEN, 0, FULL.width) };
}

/** Metros del campo → punto del dibujo (en px, para pintar marcas) */
export function courtToScreen(l: number, a: number, w: number, h: number, o: CourtOrientation): { px: number; py: number } {
  const X = l + MARGIN;
  const Y = a * WIDEN + MARGIN;
  if (o === 'horizontal') return { px: (X / DRAW.w) * w, py: (Y / DRAW.h) * h };
  return { px: (Y / DRAW.h) * w, py: ((DRAW.w - X) / DRAW.w) * h };
}

/** Metros del campo → canasta atacada (la de esa mitad) y posición en media cancha (0–1) */
export function courtToHalf(l: number, a: number): { end: End; x: number; y: number } {
  if (l >= FULL.half) {
    // Mitad B: mirando al fondo B, la izquierda es a = 0
    return { end: 'B', x: a / FULL.width, y: (FULL.length - l) / FULL.half };
  }
  // Mitad A: mirando al fondo A, la izquierda es a = 15
  return { end: 'A', x: 1 - a / FULL.width, y: l / FULL.half };
}

/** Posición en media cancha de la canasta `end` → metros del campo */
export function halfToCourt(end: End, x: number, y: number): { l: number; a: number } {
  if (end === 'B') return { l: FULL.length - y * FULL.half, a: x * FULL.width };
  return { l: y * FULL.half, a: (1 - x) * FULL.width };
}

export const otherEnd = (e: End): End => (e === 'A' ? 'B' : 'A');

/**
 * Canasta que ataca NUESTRO equipo en este periodo: la elegida al empezar y, como en la pista, se
 * cambia en el descanso (las prórrogas siguen como la segunda parte).
 */
export function ourEndInPeriod(startEnd: End, period: number, periods: number): End {
  const secondHalf = period > Math.floor(periods / 2);
  return secondHalf ? otherEnd(startEnd) : startEnd;
}

export type ShotSpot = {
  /** Quién tira: el que ataca la canasta de esa mitad */
  side: 'us' | 'them';
  /** Posición guardada (media cancha, respecto a la canasta atacada) */
  x: number;
  y: number;
  points: 2 | 3;
  /** Punto tocado (metros del campo), para pintarlo */
  l: number;
  a: number;
};

/** Toque en el campo → de quién es el tiro y si vale 2 o 3 */
export function spotFromCourt(l: number, a: number, ourEnd: End): ShotSpot {
  const h = courtToHalf(l, a);
  return {
    side: h.end === ourEnd ? 'us' : 'them',
    x: h.x,
    y: h.y,
    points: isThree(h.x, h.y) ? 3 : 2,
    l,
    a,
  };
}
