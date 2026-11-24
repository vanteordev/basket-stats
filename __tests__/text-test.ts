import { normalizeForCompare, playerFullName, playerShortName, teamInitials } from '@/lib/text';

describe('normalizeForCompare (confirmación de borrados)', () => {
  it('ignora mayúsculas, tildes y espacios sobrantes', () => {
    expect(normalizeForCompare('  CB  Alcalá ')).toBe(normalizeForCompare('cb alcala'));
  });
  it('distingue textos realmente distintos', () => {
    expect(normalizeForCompare('Alcalá')).not.toBe(normalizeForCompare('Alcorcón'));
  });
  it('la ñ se compara como n (vale para confirmar escribiendo sin ñ)', () => {
    expect(normalizeForCompare('Peña')).toBe('pena'); // NFD separa la virgulilla
  });
});

describe('teamInitials (escudo genérico)', () => {
  it('toma la inicial de hasta 3 palabras', () => {
    expect(teamInitials('Club Baloncesto Alcalá')).toBe('CBA');
    expect(teamInitials('Real Club Deportivo Espanyol')).toBe('RCD');
  });
  it('con una sola palabra usa sus 3 primeras letras', () => {
    expect(teamInitials('Estudiantes')).toBe('EST');
  });
  it('sin nombre → null', () => {
    expect(teamInitials('   ')).toBeNull();
  });
});

describe('nombres de jugador', () => {
  const juan = { first_name: 'Juan', last_name: 'García López', nickname: null };
  it('nombre completo', () => {
    expect(playerFullName(juan)).toBe('Juan García López');
    expect(playerFullName({ first_name: 'Leo', last_name: null, nickname: null })).toBe('Leo');
  });
  it('nombre corto: nombre + inicial del apellido', () => {
    expect(playerShortName(juan)).toBe('Juan G.');
  });
  it('nombre corto: el apodo tiene prioridad', () => {
    expect(playerShortName({ ...juan, nickname: 'Juanito' })).toBe('Juanito');
  });
  it('nombre corto sin apellidos ni apodo', () => {
    expect(playerShortName({ first_name: 'Leo', last_name: null, nickname: '  ' })).toBe('Leo');
  });
});
