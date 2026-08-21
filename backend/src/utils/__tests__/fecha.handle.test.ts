import { afterEach, describe, it, expect, vi } from 'vitest';
import { fechaEn, hoy } from '../fecha.handle.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('fecha.handle', () => {
  it('no se adelanta de día cuando en UTC ya es mañana', () => {
    // 23:30 del 21/08 en Argentina = 02:30 del 22/08 en UTC.
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-22T02:30:00Z'));

    expect(hoy()).toBe('2026-08-21');
  });

  it('a la mañana devuelve el mismo día que UTC', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-21T13:00:00Z'));

    expect(hoy()).toBe('2026-08-21');
  });

  it('suma días sobre la fecha calendario', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-22T02:30:00Z'));

    expect(fechaEn(0)).toBe('2026-08-21');
    expect(fechaEn(7)).toBe('2026-08-28');
  });

  it('cruza bien el fin de mes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-30T12:00:00Z'));

    expect(fechaEn(3)).toBe('2026-02-02');
  });
});
