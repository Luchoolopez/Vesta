import { fromIsoDate, maskDate, toIsoDate } from '../fecha';

describe('toIsoDate', () => {
  it('pasa DD/MM/AAAA al formato del backend', () => {
    expect(toIsoDate('28/10/2026')).toBe('2026-10-28');
  });

  it('devuelve null si la fecha está incompleta', () => {
    expect(toIsoDate('28/10')).toBeNull();
    expect(toIsoDate('28/10/26')).toBeNull();
    expect(toIsoDate('')).toBeNull();
  });

  it('no acepta texto que no sea una fecha', () => {
    expect(toIsoDate('mañana')).toBeNull();
  });
});

describe('fromIsoDate', () => {
  it('pasa el formato del backend a DD/MM/AAAA', () => {
    expect(fromIsoDate('2026-10-28')).toBe('28/10/2026');
  });

  it('tolera la fecha con hora, como la manda MySQL', () => {
    expect(fromIsoDate('2026-10-28T00:00:00.000Z')).toBe('28/10/2026');
  });

  it('devuelve vacío cuando no hay fecha', () => {
    expect(fromIsoDate(null)).toBe('');
    expect(fromIsoDate(undefined)).toBe('');
  });
});

describe('maskDate', () => {
  it('va poniendo las barras mientras se escribe', () => {
    expect(maskDate('2')).toBe('2');
    expect(maskDate('28')).toBe('28');
    expect(maskDate('2810')).toBe('28/10');
    expect(maskDate('28102026')).toBe('28/10/2026');
  });

  it('ignora lo que no sean números', () => {
    expect(maskDate('28/10/2026')).toBe('28/10/2026');
    expect(maskDate('28-10-2026')).toBe('28/10/2026');
  });

  it('corta en 8 dígitos', () => {
    expect(maskDate('281020269999')).toBe('28/10/2026');
  });

  it('ida y vuelta con toIsoDate', () => {
    expect(toIsoDate(maskDate('15092026'))).toBe('2026-09-15');
  });
});
