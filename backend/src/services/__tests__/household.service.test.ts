import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import { sequelize, HouseholdInvitation, User } from '../../models/index.js';
import * as auth from '../auth.service.js';
import * as household from '../household.service.js';

let anfitrion: { id: number; householdId: number };
let invitado: { id: number; householdId: number };

beforeEach(async () => {
  await sequelize.sync({ force: true });

  const a = await auth.register({ nombre: 'Sofía', email: 'sofia@vesta.dev', password: 'secreto123' });
  anfitrion = { id: a.user.id, householdId: a.user.householdId };

  const b = await auth.register({ nombre: 'Juan', email: 'juan@vesta.dev', password: 'secreto123' });
  invitado = { id: b.user.id, householdId: b.user.householdId };
});

afterAll(async () => {
  await sequelize.close();
});

describe('household.invite', () => {
  it('crea una invitación pendiente con código', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });

    expect(inv.estado).toBe('pendiente');
    expect(inv.codigo).toHaveLength(8);
    expect(inv.vencida).toBe(false);
  });

  it('reutiliza la invitación pendiente en vez de acumular códigos', async () => {
    const primera = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });
    const segunda = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });

    expect(segunda.codigo).toBe(primera.codigo);
    expect(await HouseholdInvitation.count()).toBe(1);
  });

  it('rechaza invitar a alguien que ya está en el hogar', async () => {
    await expect(
      household.invite(anfitrion.householdId, anfitrion.id, { email: 'sofia@vesta.dev' }),
    ).rejects.toThrow(/ya forma parte/);
  });
});

describe('household.acceptInvitation', () => {
  it('mueve al invitado al hogar y marca la invitación como aceptada', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });
    const hogar = await household.acceptInvitation(invitado.id, inv.codigo);

    expect(hogar.id).toBe(anfitrion.householdId);
    expect(hogar.members).toHaveLength(2);

    const user = await User.findByPk(invitado.id);
    expect(user?.householdId).toBe(anfitrion.householdId);
    expect(user?.rolHogar).toBe('member');

    const guardada = await HouseholdInvitation.findByPk(inv.id);
    expect(guardada?.estado).toBe('aceptada');
  });

  it('acepta el código en minúsculas y con espacios', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });
    const hogar = await household.acceptInvitation(invitado.id, ` ${inv.codigo.toLowerCase()} `);

    expect(hogar.id).toBe(anfitrion.householdId);
  });

  it('rechaza un código inexistente', async () => {
    await expect(household.acceptInvitation(invitado.id, 'NOEXISTE')).rejects.toThrow(/no es válido/);
  });

  it('rechaza un código vencido', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });
    await HouseholdInvitation.update(
      { expiraEn: new Date(Date.now() - 1000) },
      { where: { id: inv.id } },
    );

    await expect(household.acceptInvitation(invitado.id, inv.codigo)).rejects.toThrow(/venció/);
  });

  it('un código cancelado deja de servir', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });
    await household.cancelInvitation(anfitrion.householdId, inv.id);

    await expect(household.acceptInvitation(invitado.id, inv.codigo)).rejects.toThrow(/no es válido/);
  });

  it('no se puede cancelar una invitación de otro hogar', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, { email: 'juan@vesta.dev' });

    await expect(household.cancelInvitation(invitado.householdId, inv.id)).rejects.toThrow(
      /no encontrada/,
    );
  });
});

describe('household.removeMember', () => {
  it('la devuelve a SU hogar, con la despensa que tenía antes de entrar', async () => {
    const { Product } = await import('../../models/index.js');

    // Juan tenía su propia despensa antes de sumarse a la familia.
    const suyo = await Product.create({
      householdId: invitado.householdId,
      nombre: 'Café de Juan',
      unidad: 'paquete',
    });

    const inv = await household.invite(anfitrion.householdId, anfitrion.id, {
      email: 'juan@vesta.dev',
    });
    await household.acceptInvitation(invitado.id, inv.codigo);

    // Adentro de la familia no ve lo suyo, ve lo de la familia.
    expect((await User.findByPk(invitado.id))?.householdId).toBe(anfitrion.householdId);

    await household.removeMember(anfitrion.householdId, anfitrion.id, invitado.id);

    // Al salir vuelve a su hogar original, con su café intacto.
    const user = await User.findByPk(invitado.id);
    expect(user?.householdId).toBe(invitado.householdId);
    expect(user?.rolHogar).toBe('owner');
    expect(await Product.count({ where: { householdId: user!.householdId } })).toBe(1);
    expect((await Product.findByPk(suyo.id))?.nombre).toBe('Café de Juan');
  });

  it('si su hogar original ya no existe, le crea uno nuevo con ubicaciones', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, {
      email: 'juan@vesta.dev',
    });
    await household.acceptInvitation(invitado.id, inv.codigo);

    const { Household, Location } = await import('../../models/index.js');
    await Household.destroy({ where: { id: invitado.householdId } });

    const hogar = await household.removeMember(anfitrion.householdId, anfitrion.id, invitado.id);

    expect(hogar.members).toHaveLength(1);

    const user = await User.findByPk(invitado.id);
    expect(user?.householdId).not.toBe(anfitrion.householdId);
    expect(user?.rolHogar).toBe('owner');
    expect(await Location.count({ where: { householdId: user!.householdId } })).toBe(6);
  });

  it('solo puede sacar quien administra el hogar', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, {
      email: 'juan@vesta.dev',
    });
    await household.acceptInvitation(invitado.id, inv.codigo);

    await expect(
      household.removeMember(anfitrion.householdId, invitado.id, anfitrion.id),
    ).rejects.toThrow(/administra/);
  });

  it('no se puede sacar a sí misma', async () => {
    await expect(
      household.removeMember(anfitrion.householdId, anfitrion.id, anfitrion.id),
    ).rejects.toThrow(/vos misma/);
  });
});

describe('household.previewInvitation y rejectInvitation', () => {
  it('el preview muestra a dónde entra sin cambiar nada', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, {
      email: 'juan@vesta.dev',
      nombre: 'Tío Juan',
    });

    const preview = await household.previewInvitation(invitado.id, inv.codigo);

    expect(preview.invitadoPor).toContain('Sofía');
    expect(preview.hogar.miembros).toHaveLength(1);
    expect(preview.dejaAtras?.quedaVacio).toBe(true);

    // Mirar no une a nadie.
    const user = await User.findByPk(invitado.id);
    expect(user?.householdId).toBe(invitado.householdId);
  });

  it('rechazar deja el código inservible', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, {
      email: 'juan@vesta.dev',
    });

    await household.rejectInvitation(inv.codigo);

    await expect(household.acceptInvitation(invitado.id, inv.codigo)).rejects.toThrow(
      /no es válido/,
    );
  });

  it('guarda el nombre para mostrar en pendientes', async () => {
    await household.invite(anfitrion.householdId, anfitrion.id, {
      email: 'juan@vesta.dev',
      nombre: 'Tío Juan',
    });

    const [pendiente] = await household.listInvitations(anfitrion.householdId);
    expect(pendiente.nombre).toBe('Tío Juan');
  });
});

describe('household.leaveHousehold', () => {
  it('salir devuelve a la persona a su hogar original', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, {
      email: 'juan@vesta.dev',
    });
    await household.acceptInvitation(invitado.id, inv.codigo);

    await household.leaveHousehold(invitado.id);

    const user = await User.findByPk(invitado.id);
    expect(user?.householdId).toBe(invitado.householdId);
    expect(user?.rolHogar).toBe('owner');
  });

  it('quien administra no puede irse dejando gente adentro', async () => {
    const inv = await household.invite(anfitrion.householdId, anfitrion.id, {
      email: 'juan@vesta.dev',
    });
    await household.acceptInvitation(invitado.id, inv.codigo);

    await expect(household.leaveHousehold(anfitrion.id)).rejects.toThrow(/Administrás/);
  });

  it('no se puede salir de un hogar donde se está sola', async () => {
    await expect(household.leaveHousehold(anfitrion.id)).rejects.toThrow(/tu propio hogar/);
  });
});
