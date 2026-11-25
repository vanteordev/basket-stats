/**
 * Campo completo del partido en directo: de un toque en pantalla a "tiro de 2/3 de tal equipo",
 * con la posición guardada igual que siempre (media cancha), en horizontal y en vertical.
 */
import { isThree } from '@/lib/stats/court';
import {
  aspectOf,
  courtToHalf,
  courtToScreen,
  DRAW,
  FULL,
  halfToCourt,
  ourEndInPeriod,
  screenToCourt,
  spotFromCourt,
  WIDEN,
} from '@/lib/stats/fullCourt';

describe('campo completo', () => {
  it('pantalla ↔ campo, en horizontal y en vertical (ida y vuelta)', () => {
    for (const o of ['horizontal', 'vertical'] as const) {
      const w = o === 'horizontal' ? 600 : 300;
      const h = w / aspectOf(o);
      for (const [l, a] of [
        [0, 0],
        [28, 15],
        [5.3, 1.2],
        [20, 13.9],
      ]) {
        const { px, py } = courtToScreen(l, a, w, h, o);
        const back = screenToCourt(px, py, w, h, o);
        expect(back.l).toBeCloseTo(l, 6);
        expect(back.a).toBeCloseTo(a, 6);
      }
    }
  });

  it('en vertical la canasta B queda arriba y la banda a = 0 a la izquierda', () => {
    const w = 300;
    const h = w / aspectOf('vertical');
    expect(courtToScreen(28, 7.5, w, h, 'vertical').py).toBeLessThan(courtToScreen(0, 7.5, w, h, 'vertical').py);
    expect(courtToScreen(14, 0, w, h, 'vertical').px).toBeLessThan(courtToScreen(14, 15, w, h, 'vertical').px);
  });

  it('un toque fuera de las líneas se queda en la línea', () => {
    const w = 600;
    const h = w / aspectOf('horizontal');
    expect(screenToCourt(0, 0, w, h, 'horizontal')).toEqual({ l: 0, a: 0 });
    expect(screenToCourt(w, h, w, h, 'horizontal')).toEqual({ l: FULL.length, a: FULL.width });
  });

  it('el ancho se dibuja un 10 % más ancho, pero se calcula con las medidas reales', () => {
    expect(WIDEN).toBe(1.1);
    expect(DRAW.h).toBeCloseTo(15 * 1.1 + 2, 6);
    // Esquina: a 0,6 m de la banda es triple aunque en pantalla haya más sitio
    const s = spotFromCourt(27, 0.6, 'B');
    expect(s.points).toBe(3);
    expect(spotFromCourt(27, 1.2, 'B').points).toBe(2);
  });

  it('cada mitad es de la canasta que se ataca allí; se guarda como media cancha de siempre', () => {
    // Mitad B (derecha): mirando al fondo B, a = 0 es la izquierda
    expect(courtToHalf(25, 0)).toEqual({ end: 'B', x: 0, y: 3 / 14 });
    // Mitad A: mirando al fondo A, la izquierda es a = 15
    expect(courtToHalf(3, 15)).toEqual({ end: 'A', x: 0, y: 3 / 14 });
    // Ida y vuelta
    for (const end of ['A', 'B'] as const) {
      const { l, a } = halfToCourt(end, 0.3, 0.6);
      const back = courtToHalf(l, a);
      expect(back.end).toBe(end);
      expect(back.x).toBeCloseTo(0.3, 6);
      expect(back.y).toBeCloseTo(0.6, 6);
    }
  });

  it('2 o 3 y de qué equipo, según dónde se toque', () => {
    // Atacamos B
    expect(spotFromCourt(25, 7.5, 'B')).toMatchObject({ side: 'us', points: 2 });
    expect(spotFromCourt(19, 7.5, 'B')).toMatchObject({ side: 'us', points: 3 });
    expect(spotFromCourt(3, 7.5, 'B')).toMatchObject({ side: 'them', points: 2 });
    expect(spotFromCourt(9, 7.5, 'B')).toMatchObject({ side: 'them', points: 3 });
    // Si atacamos A, al revés
    expect(spotFromCourt(3, 7.5, 'A')).toMatchObject({ side: 'us', points: 2 });
    // Coincide con la regla de siempre de la media cancha
    for (const [l, a] of [
      [27.5, 0.8],
      [21.3, 7.5],
      [24, 2],
      [15, 7.5],
    ]) {
      const s = spotFromCourt(l, a, 'B');
      expect(s.points === 3).toBe(isThree(s.x, s.y));
    }
  });

  it('en el descanso se cambia de canasta (y las prórrogas siguen como la segunda parte)', () => {
    expect([1, 2, 3, 4, 5, 6].map((p) => ourEndInPeriod('B', p, 4))).toEqual(['B', 'B', 'A', 'A', 'A', 'A']);
    expect([1, 2, 3].map((p) => ourEndInPeriod('A', p, 2))).toEqual(['A', 'B', 'B']);
  });
});
