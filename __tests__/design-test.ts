/**
 * Diseños que se prueban con el botón 🎨 (solo desarrollo): combinar lo guardado con el diseño
 * elegido, colores de cada combinación y el ajuste de letra "Apple".
 */
import { DEFAULT_DESIGN, DESIGN_ASPECTS, PRESETS, paletteFor, resolveDesign, type Design } from '@/design/options';
import { appleStyle, pistaStyle, tint } from '@/theme';

const apple = PRESETS.find((p) => p.id === 'e3')!.design;

describe('diseños (botón 🎨)', () => {
  it('sin nada guardado se usa el diseño elegido', () => {
    expect(resolveDesign(null)).toEqual(DEFAULT_DESIGN);
    expect(resolveDesign('basura')).toEqual(DEFAULT_DESIGN);
  });
  it('se pueden combinar aspectos (p. ej. azul oscuro con la transición lateral)', () => {
    expect(resolveDesign({ palette: 'oscuro', loadingExit: 'lateral' })).toEqual({ ...DEFAULT_DESIGN, palette: 'oscuro', loadingExit: 'lateral' });
  });
  it('una opción que ya no existe vuelve a la elegida', () => {
    expect(resolveDesign({ palette: 'morado', loadingExit: 'fundido' })).toEqual({ ...DEFAULT_DESIGN, loadingExit: 'fundido' });
  });
  it('las estéticas completas y el diseño elegido usan opciones que existen', () => {
    for (const d of [DEFAULT_DESIGN, ...PRESETS.map((p) => p.design)]) {
      for (const a of DESIGN_ASPECTS) expect(Object.keys(a.options)).toContain(d[a.key]);
    }
  });
  it('todas las combinaciones de colores tienen los mismos colores', () => {
    const keys = Object.keys(paletteFor(DEFAULT_DESIGN, 'light').colors).sort();
    for (const palette of ['oscuro', 'claro', 'apple', 'pista'] as const)
      for (const appearance of ['clara', 'oscura', 'auto'] as const)
        for (const accent of ['naranja', 'azul'] as const) {
          const d: Design = { ...DEFAULT_DESIGN, palette, appearance, accent };
          expect(Object.keys(paletteFor(d, 'dark').colors).sort()).toEqual(keys);
        }
  });
  it('Apple automática sigue al móvil; clara/oscura no', () => {
    expect(paletteFor({ ...apple, appearance: 'auto' }, 'dark')).toMatchObject({ statusBar: 'light', colors: { background: '#000000' } });
    expect(paletteFor({ ...apple, appearance: 'auto' }, 'light')).toMatchObject({ statusBar: 'dark', colors: { background: '#F2F2F7' } });
    expect(paletteFor({ ...apple, appearance: 'clara' }, 'dark').colors.background).toBe('#F2F2F7');
    expect(paletteFor({ ...apple, accent: 'azul', appearance: 'clara' }, null).colors.primary).toBe('#007AFF');
    // Los colores fijos no dependen del móvil
    expect(paletteFor({ ...apple, palette: 'claro' }, 'dark').colors.background).toBe('#FFFFFF');
  });
});

describe('estética 4 · Pista (la elegida)', () => {
  it('es el diseño por defecto, sigue al modo del móvil y su acento se lee con texto blanco', () => {
    expect(DEFAULT_DESIGN).toEqual(PRESETS.find((p) => p.id === 'e4')!.design);
    expect(paletteFor(DEFAULT_DESIGN, 'light')).toMatchObject({ dark: false, colors: { background: '#F6F5F2', primary: '#C84B1A' } });
    expect(paletteFor(DEFAULT_DESIGN, 'dark')).toMatchObject({ dark: true, statusBar: 'light', colors: { background: '#121315' } });
  });
  it('quita las MAYÚSCULAS espaciadas, los pesos excesivos y ajusta la letra a su escala', () => {
    expect(pistaStyle({ fontSize: 13, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' })).toEqual({
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0,
      textTransform: 'none',
    });
    expect(pistaStyle({ fontSize: 26 })).toEqual({ fontSize: 24 });
    expect(pistaStyle({ fontSize: 38, fontWeight: '900' })).toEqual({ fontSize: 38, fontWeight: '700' });
  });
  it('colores con transparencia para los fondos teñidos', () => {
    expect(tint('#C84B1A', 0.12)).toBe('rgba(200,75,26,0.12)');
    expect(tint('rgba(1,2,3,0.5)', 0.1)).toBe('rgba(1,2,3,0.5)');
  });
});

describe('letra y formas Apple', () => {
  it('ajusta tamaños y pesos a la escala de Apple, sin tocar las cifras grandes', () => {
    expect(appleStyle({ fontSize: 14, fontWeight: '800' })).toEqual({ fontSize: 13, fontWeight: '700' });
    expect(appleStyle({ fontSize: 24, lineHeight: 30, fontWeight: '900' })).toEqual({ fontSize: 22, lineHeight: 28, fontWeight: '700' });
    expect(appleStyle({ fontSize: 9 })).toEqual({ fontSize: 11 });
    expect(appleStyle({ fontSize: 48, fontWeight: '800' })).toEqual({ fontSize: 48, fontWeight: '700' });
    expect(appleStyle({ fontSize: 17, fontWeight: '600' })).toEqual({ fontSize: 17, fontWeight: '600' });
  });
});
