import {
  ageOn,
  formatDisplayDate,
  formatMatchDate,
  isValidTime,
  maskDateInput,
  maskTimeInput,
  parseDisplayDate,
  toIsoDate,
} from '@/lib/dates';

describe('parseDisplayDate (dd/mm/aaaa → ISO)', () => {
  it('convierte una fecha correcta', () => {
    expect(parseDisplayDate('29/11/2026')).toBe('2026-11-29');
  });
  it('admite día y mes de una cifra y espacios alrededor', () => {
    expect(parseDisplayDate(' 5/3/2010 ')).toBe('2010-03-05');
  });
  it('acepta el 29 de febrero solo en años bisiestos', () => {
    expect(parseDisplayDate('29/02/2028')).toBe('2028-02-29');
    expect(parseDisplayDate('29/02/2027')).toBeNull();
  });
  it('rechaza días y meses imposibles', () => {
    expect(parseDisplayDate('31/04/2026')).toBeNull();
    expect(parseDisplayDate('00/01/2026')).toBeNull();
    expect(parseDisplayDate('10/13/2026')).toBeNull();
  });
  it('rechaza formatos incorrectos y años fuera de rango', () => {
    expect(parseDisplayDate('2026-11-29')).toBeNull();
    expect(parseDisplayDate('29/11/26')).toBeNull();
    expect(parseDisplayDate('')).toBeNull();
    expect(parseDisplayDate('01/01/1800')).toBeNull();
  });
});

describe('formatDisplayDate / toIsoDate / formatMatchDate', () => {
  it('formatea ISO a dd/mm/aaaa', () => {
    expect(formatDisplayDate('2026-03-05')).toBe('05/03/2026');
  });
  it('devuelve texto vacío sin fecha', () => {
    expect(formatDisplayDate(null)).toBe('');
    expect(formatDisplayDate(undefined)).toBe('');
  });
  it('ida y vuelta: parse(format(x)) === x', () => {
    expect(parseDisplayDate(formatDisplayDate('2010-12-31'))).toBe('2010-12-31');
  });
  it('toIsoDate usa la fecha local con ceros a la izquierda', () => {
    expect(toIsoDate(new Date(2026, 0, 7))).toBe('2026-01-07');
  });
  it('formatMatchDate añade el día de la semana', () => {
    expect(formatMatchDate('2026-11-28')).toBe('sáb 28/11/2026');
    expect(formatMatchDate('2026-11-30')).toBe('lun 30/11/2026');
  });
});

describe('ageOn (edad cumplida)', () => {
  const today = new Date(2026, 10, 25); // 25/11/2026
  it('cuenta años cumplidos', () => {
    expect(ageOn('2010-03-15', today)).toBe(16);
  });
  it('aún no ha cumplido si el cumpleaños es más tarde en el año', () => {
    expect(ageOn('2010-12-01', today)).toBe(15);
    expect(ageOn('2010-11-26', today)).toBe(15);
  });
  it('el mismo día del cumpleaños ya los cumple', () => {
    expect(ageOn('2010-11-25', today)).toBe(16);
  });
  it('sin fecha o fecha futura → null', () => {
    expect(ageOn(null, today)).toBeNull();
    expect(ageOn('2030-01-01', today)).toBeNull();
  });
});

describe('isValidTime (hh:mm)', () => {
  it('acepta horas válidas', () => {
    ['00:00', '9:05', '18:30', '23:59'].forEach((t) => expect(isValidTime(t)).toBe(true));
  });
  it('rechaza horas inválidas', () => {
    ['24:00', '18:60', '1830', '', 'aa:bb'].forEach((t) => expect(isValidTime(t)).toBe(false));
  });
});

describe('máscaras de escritura con teclado numérico', () => {
  it('maskDateInput añade las barras', () => {
    expect(maskDateInput('29')).toBe('29');
    expect(maskDateInput('2911')).toBe('29/11');
    expect(maskDateInput('29112026')).toBe('29/11/2026');
  });
  it('maskDateInput ignora letras y corta a 8 cifras', () => {
    expect(maskDateInput('29/11/2026999')).toBe('29/11/2026');
    expect(maskDateInput('ab12')).toBe('12');
  });
  it('maskTimeInput añade los dos puntos', () => {
    expect(maskTimeInput('18')).toBe('18');
    expect(maskTimeInput('1830')).toBe('18:30');
    expect(maskTimeInput('18:305')).toBe('18:30');
  });
});
