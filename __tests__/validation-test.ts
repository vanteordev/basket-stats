import { readableTextColor } from '@/lib/colors';
import { isValidJerseyNumber, isValidPin, parseMeasure } from '@/lib/validation';

describe('isValidJerseyNumber (dorsal)', () => {
  it('acepta 0, 00 y de 1 a 99', () => {
    ['0', '00', '1', '7', '23', '99'].forEach((n) => expect(isValidJerseyNumber(n)).toBe(true));
  });
  it('rechaza ceros a la izquierda, 3 cifras, negativos y texto', () => {
    ['07', '100', '-1', '', 'a', '1.5'].forEach((n) => expect(isValidJerseyNumber(n)).toBe(false));
  });
});

describe('parseMeasure (altura / peso opcionales)', () => {
  it('vacío → válido y sin valor', () => {
    expect(parseMeasure('', 100, 250)).toEqual({ ok: true, value: null });
    expect(parseMeasure('   ', 100, 250)).toEqual({ ok: true, value: null });
  });
  it('número dentro del rango', () => {
    expect(parseMeasure('185', 100, 250)).toEqual({ ok: true, value: 185 });
    expect(parseMeasure('100', 100, 250)).toEqual({ ok: true, value: 100 });
  });
  it('fuera de rango o no entero → error', () => {
    expect(parseMeasure('99', 100, 250).ok).toBe(false);
    expect(parseMeasure('251', 100, 250).ok).toBe(false);
    expect(parseMeasure('1.85', 100, 250).ok).toBe(false);
    expect(parseMeasure('abc', 100, 250).ok).toBe(false);
  });
});

describe('isValidPin', () => {
  it('exactamente 4 cifras', () => {
    expect(isValidPin('0000')).toBe(true);
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12345')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });
});

describe('readableTextColor (texto legible sobre el color del equipo)', () => {
  it('texto oscuro sobre colores claros', () => {
    expect(readableTextColor('#F5F5F5')).toBe('#1A1A1A'); // blanco
    expect(readableTextColor('#FBC02D')).toBe('#1A1A1A'); // amarillo
  });
  it('texto blanco sobre colores oscuros', () => {
    expect(readableTextColor('#0D2240')).toBe('#FFFFFF'); // azul marino
    expect(readableTextColor('#D32F2F')).toBe('#FFFFFF'); // rojo
  });
});
