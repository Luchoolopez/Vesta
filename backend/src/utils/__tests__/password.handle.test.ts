import { describe, it, expect } from 'vitest';
import { hashPassword, comparePassword } from '../password.handle.js';

describe('password.handle', () => {
  it('hashea la contraseña (no queda en texto plano)', async () => {
    const hash = await hashPassword('secreto123');
    expect(hash).not.toBe('secreto123');
    expect(hash.length).toBeGreaterThan(20);
  });

  it('verifica correctamente contraseña válida e inválida', async () => {
    const hash = await hashPassword('secreto123');
    expect(await comparePassword('secreto123', hash)).toBe(true);
    expect(await comparePassword('incorrecta', hash)).toBe(false);
  });
});
