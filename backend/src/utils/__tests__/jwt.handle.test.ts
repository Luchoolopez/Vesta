import { describe, it, expect } from 'vitest';
import {
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../jwt.handle.js';

describe('jwt.handle', () => {
  it('firma y verifica un access token conservando el payload', () => {
    const token = signAccessToken({ sub: 1, householdId: 2 });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe(1);
    expect(payload.householdId).toBe(2);
  });

  it('un refresh token no es válido como access token (secretos distintos)', () => {
    const refreshToken = signRefreshToken({ sub: 5, householdId: 9 });
    expect(() => verifyAccessToken(refreshToken)).toThrow();
    expect(verifyRefreshToken(refreshToken).sub).toBe(5);
  });

  it('rechaza tokens manipulados', () => {
    const token = signAccessToken({ sub: 1, householdId: 1 });
    expect(() => verifyAccessToken(token + 'tampered')).toThrow();
  });
});
