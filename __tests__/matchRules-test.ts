import {
  DEFAULT_FORMAT,
  formatMatchFormat,
  matchOutcome,
  parseFormatNumber,
  validateLineup,
} from '@/lib/matchRules';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i + 1}`);

describe('validateLineup (convocatoria y quinteto)', () => {
  it('10 convocados y 5 titulares convocados → sin errores ni avisos', () => {
    const squad = ids(10);
    expect(validateLineup(squad, squad.slice(0, 5))).toEqual({ errors: [], warnings: [] });
  });
  it('menos de 5 convocados → error', () => {
    const r = validateLineup(ids(4), ids(4));
    expect(r.errors.some((e) => e.startsWith('Convoca al menos 5'))).toBe(true);
  });
  it('más de 12 convocados → solo aviso (se permite)', () => {
    const squad = ids(13);
    const r = validateLineup(squad, squad.slice(0, 5));
    expect(r.errors).toEqual([]);
    expect(r.warnings).toHaveLength(1);
  });
  it('quinteto incompleto → error indicando cuántos lleva', () => {
    const r = validateLineup(ids(8), ids(3));
    expect(r.errors).toContain('Elige 5 jugadores para el quinteto inicial (llevas 3).');
  });
  it('titular no convocado → error', () => {
    const r = validateLineup(ids(8), ['p1', 'p2', 'p3', 'p4', 'p99']);
    expect(r.errors).toContain('Hay jugadores en el quinteto que no están convocados.');
  });
});

describe('formato del partido', () => {
  it('por defecto 4 × 10 con prórroga de 5', () => {
    expect(DEFAULT_FORMAT).toEqual({ periods: 4, periodMinutes: 10, overtimeMinutes: 5 });
    expect(formatMatchFormat(DEFAULT_FORMAT)).toBe('4 × 10 min · prórroga 5 min');
  });
  it('parseFormatNumber valida enteros dentro del rango', () => {
    expect(parseFormatNumber('4', 1, 8)).toBe(4);
    expect(parseFormatNumber('0', 1, 8)).toBeNull();
    expect(parseFormatNumber('9', 1, 8)).toBeNull();
    expect(parseFormatNumber('', 1, 8)).toBeNull();
    expect(parseFormatNumber('2.5', 1, 8)).toBeNull();
  });
});

describe('matchOutcome', () => {
  it('victoria, derrota y empate', () => {
    expect(matchOutcome(70, 65)).toBe('victoria');
    expect(matchOutcome(60, 65)).toBe('derrota');
    expect(matchOutcome(60, 60)).toBe('empate');
  });
  it('sin marcador → null', () => {
    expect(matchOutcome(null, 60)).toBeNull();
    expect(matchOutcome(60, null)).toBeNull();
  });
});
