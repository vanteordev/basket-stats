/**
 * Diseños que se prueban con el botón 🎨 (solo desarrollo): combinar lo guardado con el diseño
 * elegido y que cada opción esté completa.
 */
import { DEFAULT_DESIGN, DESIGN_ASPECTS, PALETTES, resolveDesign } from '@/design/options';

describe('diseños (botón 🎨)', () => {
  it('sin nada guardado se usa el diseño elegido', () => {
    expect(resolveDesign(null)).toEqual(DEFAULT_DESIGN);
    expect(resolveDesign('basura')).toEqual(DEFAULT_DESIGN);
  });
  it('se pueden combinar aspectos (p. ej. azul oscuro con la transición lateral)', () => {
    expect(resolveDesign({ palette: 'oscuro', loadingExit: 'lateral' })).toEqual({ palette: 'oscuro', loadingExit: 'lateral' });
    expect(resolveDesign({ palette: 'oscuro' })).toEqual({ ...DEFAULT_DESIGN, palette: 'oscuro' });
  });
  it('una opción que ya no existe vuelve a la elegida', () => {
    expect(resolveDesign({ palette: 'morado', loadingExit: 'lateral' })).toEqual({ ...DEFAULT_DESIGN, loadingExit: 'lateral' });
  });
  it('todas las paletas tienen los mismos colores y el diseño elegido existe', () => {
    const keys = Object.keys(PALETTES.claro.colors).sort();
    for (const p of Object.values(PALETTES)) expect(Object.keys(p.colors).sort()).toEqual(keys);
    for (const a of DESIGN_ASPECTS) expect(Object.keys(a.options)).toContain(DEFAULT_DESIGN[a.key]);
  });
});
