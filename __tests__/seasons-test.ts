import { currentSeason, nextSeason, parseSeason, seasonName } from '@/lib/seasons';

describe('seasonName', () => {
  it('genera el nombre con el año siguiente en dos cifras', () => {
    expect(seasonName(2026)).toBe('2026/27');
    expect(seasonName(2009)).toBe('2009/10');
  });
  it('cambio de siglo', () => {
    expect(seasonName(2099)).toBe('2099/00');
  });
});

describe('currentSeason (desde julio cuenta la siguiente)', () => {
  it('en noviembre es la temporada que empezó ese año', () => {
    expect(currentSeason(new Date(2026, 10, 25))).toEqual({ name: '2026/27', startYear: 2026 });
  });
  it('en marzo sigue siendo la del año anterior', () => {
    expect(currentSeason(new Date(2027, 2, 1))).toEqual({ name: '2026/27', startYear: 2026 });
  });
  it('el 30 de junio todavía es la anterior y el 1 de julio ya la nueva', () => {
    expect(currentSeason(new Date(2027, 5, 30)).name).toBe('2026/27');
    expect(currentSeason(new Date(2027, 6, 1)).name).toBe('2027/28');
  });
});

describe('parseSeason (lo que escribe el usuario)', () => {
  it('acepta temporadas correctas', () => {
    expect(parseSeason('2026/27')).toEqual({ name: '2026/27', startYear: 2026 });
    expect(parseSeason(' 2027/28 ')).toEqual({ name: '2027/28', startYear: 2027 });
  });
  it('rechaza años no consecutivos', () => {
    expect(parseSeason('2026/29')).toBeNull();
  });
  it('rechaza formatos incorrectos', () => {
    ['2026-27', '26/27', '2026/2027', '', 'abcd/ef'].forEach((t) => expect(parseSeason(t)).toBeNull());
  });
});

describe('nextSeason (propuesta para "Nueva temporada")', () => {
  it('propone la siguiente a la más reciente', () => {
    expect(nextSeason(2026)).toEqual({ name: '2027/28', startYear: 2027 });
  });
  it('sin temporadas, propone la actual', () => {
    expect(nextSeason(null, new Date(2026, 10, 25))).toEqual({ name: '2026/27', startYear: 2026 });
  });
});
