import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import { sequelize, User } from '../../models/index.js';
import * as auth from '../auth.service.js';

let userId: number;

beforeEach(async () => {
  await sequelize.sync({ force: true });
  const { user } = await auth.register({
    nombre: 'Sofía',
    email: 'sofia@vesta.dev',
    password: 'secreto123',
  });
  userId = user.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('auth.updateMe', () => {
  it('guarda apellido y teléfono sin tocar el resto', async () => {
    const actualizado = await auth.updateMe(userId, {
      apellido: 'Pérez',
      telefono: '+54 9 11 4444 3333',
    });

    expect(actualizado.apellido).toBe('Pérez');
    expect(actualizado.telefono).toBe('+54 9 11 4444 3333');
    // Los campos que no viajaron quedan como estaban.
    expect(actualizado.nombre).toBe('Sofía');
    expect(actualizado.email).toBe('sofia@vesta.dev');
  });

  it('permite vaciar los campos opcionales con null', async () => {
    await auth.updateMe(userId, { telefono: '+54 11 2222 3333' });
    const actualizado = await auth.updateMe(userId, { telefono: null });

    expect(actualizado.telefono).toBeNull();
  });

  it('rechaza un email que ya usa otro usuario', async () => {
    await auth.register({ nombre: 'Otro', email: 'otro@vesta.dev', password: 'secreto123' });

    await expect(auth.updateMe(userId, { email: 'otro@vesta.dev' })).rejects.toThrow(
      /ya está registrado/,
    );

    // Y no dejó el cambio a medias.
    const user = await User.findByPk(userId);
    expect(user?.email).toBe('sofia@vesta.dev');
  });

  it('acepta el email propio sin considerarlo duplicado', async () => {
    const actualizado = await auth.updateMe(userId, {
      email: 'sofia@vesta.dev',
      nombre: 'Sofi',
    });

    expect(actualizado.nombre).toBe('Sofi');
  });

  it('nunca expone el hash de la contraseña ni el refresh token', async () => {
    const actualizado = await auth.updateMe(userId, { nombre: 'Sofi' });

    expect(actualizado).not.toHaveProperty('passwordHash');
    expect(actualizado).not.toHaveProperty('refreshToken');
  });
});
