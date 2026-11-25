/**
 * Estilo de la app (letra y formas de Apple, PROYECTO.md §4.3): el ajuste automático que hace
 * createStyles() en todas las pantallas.
 */
import { appleStyle, COLORS } from '@/theme';

describe('letra y formas Apple', () => {
  it('ajusta tamaños y pesos a la escala de Apple, sin tocar las cifras grandes', () => {
    expect(appleStyle({ fontSize: 14, fontWeight: '800' })).toEqual({ fontSize: 13, fontWeight: '700' });
    expect(appleStyle({ fontSize: 24, lineHeight: 30, fontWeight: '900' })).toEqual({ fontSize: 22, lineHeight: 28, fontWeight: '700' });
    expect(appleStyle({ fontSize: 9 })).toEqual({ fontSize: 11 });
    expect(appleStyle({ fontSize: 48, fontWeight: '800' })).toEqual({ fontSize: 48, fontWeight: '700' });
    expect(appleStyle({ fontSize: 17, fontWeight: '600' })).toEqual({ fontSize: 17, fontWeight: '600' });
  });

  it('las tarjetas pierden el borde; los botones con borde grueso lo conservan', () => {
    const card = { backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1 };
    expect(appleStyle(card).borderWidth).toBe(0);
    const button = { backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 2 };
    expect(appleStyle(button).borderWidth).toBe(2);
  });

  it('colores Apple en claro con el acento naranja', () => {
    expect(COLORS).toMatchObject({ background: '#F2F2F7', surface: '#FFFFFF', primary: '#D9661F', text: '#000000' });
  });
});
