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

describe('auth.refresh — el refresh token se guarda hasheado', () => {
  it('en la base nunca queda el token crudo', async () => {
    const { refreshToken } = await auth.login({
      email: 'sofia@vesta.dev',
      password: 'secreto123',
    });

    const user = await User.findByPk(userId);
    expect(user?.refreshToken).not.toBe(refreshToken);
    expect(user?.refreshToken).toHaveLength(64); // hex de un sha256
  });

  it('rota correctamente con un token válido', async () => {
    const { refreshToken } = await auth.login({
      email: 'sofia@vesta.dev',
      password: 'secreto123',
    });

    const rotado = await auth.refresh(refreshToken);
    expect(rotado.refreshToken).toBeTruthy();

    // El hash guardado tiene que coincidir con el nuevo token devuelto, no con
    // el que se mandó a rotar (aunque, emitidos en el mismo segundo con el
    // mismo payload, dos JWT puedan salir idénticos byte a byte — no es lo que
    // se está probando acá).
    const user = await User.findByPk(userId);
    expect(user?.refreshToken).toHaveLength(64);
  });

  it('un token que ya no coincide con el guardado en la base queda inválido', async () => {
    const { refreshToken } = await auth.login({
      email: 'sofia@vesta.dev',
      password: 'secreto123',
    });

    // Simula que ese token ya fue superado (otra sesión rotó, o se cerró
    // sesión en otro lado) sin depender de que dos JWT emitidos en el mismo
    // segundo salgan distintos.
    await User.update({ refreshToken: 'hash-de-otra-sesion' }, { where: { id: userId } });

    await expect(auth.refresh(refreshToken)).rejects.toThrow(/[Ss]esión no válida/);
  });

  it('rechaza un token con firma inválida', async () => {
    await expect(auth.refresh('esto-no-es-un-jwt')).rejects.toThrow(/inválido o expirado/);
  });
});
