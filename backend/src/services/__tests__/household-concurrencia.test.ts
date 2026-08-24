import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import { sequelize, HouseholdInvitation, User } from '../../models/index.js';
import * as auth from '../auth.service.js';
import * as household from '../household.service.js';

/**
 * Estos tests atacan el caso que más preocupa en un hogar compartido: dos
 * pedidos que llegan al mismo tiempo y se pisan.
 *
 * ⚠️ **Los tests corren sobre SQLite**, que no soporta dos transacciones a la
 * vez ("cannot start a transaction within a transaction"). Por eso lo que
 * depende de bloqueos de fila —el canje simultáneo del mismo código— no se
 * puede verificar acá y está marcado como `skip`: se verificó contra MySQL
 * real (ver to_do.md). Lo que sí se puede probar sobre SQLite queda activo.
 */

let anfitrion: { id: number; householdId: number };
let invitadoA: { id: number; householdId: number };
let invitadoB: { id: number; householdId: number };

beforeEach(async () => {
  await sequelize.sync({ force: true });

  const a = await auth.register({
    nombre: 'Sofía',
    email: 'sofia@vesta.dev',
    password: 'secreto123',
  });
  anfitrion = { id: a.user.id, householdId: a.user.householdId };

  const b = await auth.register({ nombre: 'Juan', email: 'juan@vesta.dev', password: 'secreto123' });
  invitadoA = { id: b.user.id, householdId: b.user.householdId };

  const c = await auth.register({ nombre: 'Ana', email: 'ana@vesta.dev', password: 'secreto123' });
  invitadoB = { id: c.user.id, householdId: c.user.householdId };
});

afterAll(async () => {
  await sequelize.close();
});

describe.skip('concurrencia — un mismo código usado dos veces a la vez (requiere MySQL)', () => {
  it('el código no se puede canjear dos veces aunque los pedidos lleguen juntos', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });

    // Dos personas distintas mandan el mismo código al mismo tiempo. Solo una
    // tiene que entrar: la invitación es para una persona.
    const resultados = await Promise.allSettled([
      household.acceptInvitation(invitadoA.id, inv.codigo),
      household.acceptInvitation(invitadoB.id, inv.codigo),
    ]);

    const exitos = resultados.filter((r) => r.status === 'fulfilled');
    expect(exitos).toHaveLength(1);

    // Y en la base tiene que haber entrado uno solo.
    const enElHogar = await User.count({ where: { householdId: anfitrion.householdId } });
    expect(enElHogar).toBe(2); // la anfitriona + uno
  });

  it('la invitación queda marcada como aceptada una sola vez', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });

    await Promise.allSettled([
      household.acceptInvitation(invitadoA.id, inv.codigo),
      household.acceptInvitation(invitadoB.id, inv.codigo),
    ]);

    const guardada = await HouseholdInvitation.findByPk(inv.id);
    expect(guardada?.estado).toBe('aceptada');
  });
});

describe('concurrencia — invitar dos veces al mismo tiempo', () => {
  it('no crea dos invitaciones pendientes para el mismo email', async () => {
    // Dos miembros del hogar invitan a la misma persona a la vez.
    await Promise.allSettled([
      household.invite(anfitrion.householdId, anfitrion.id, { email: 'nuevo@vesta.dev' }),
      household.invite(anfitrion.householdId, anfitrion.id, { email: 'nuevo@vesta.dev' }),
    ]);

    const pendientes = await HouseholdInvitation.count({
      where: { householdId: anfitrion.householdId, email: 'nuevo@vesta.dev', estado: 'pendiente' },
    });

    expect(pendientes).toBe(1);
  });
});
