import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import {
  sequelize,
  ActivityLog,
  Household,
  Location,
  PantryItem,
  Product,
  User,
} from '../../models/index.js';
import * as auth from '../auth.service.js';
import * as household from '../household.service.js';

let sola: { id: number; householdId: number };

beforeEach(async () => {
  await sequelize.sync({ force: true });
  const r = await auth.register({
    nombre: 'Sofía',
    email: 'sofia@vesta.dev',
    password: 'secreto123',
  });
  sola = { id: r.user.id, householdId: r.user.householdId };
});

afterAll(async () => {
  await sequelize.close();
});

/** Registra a alguien y lo mete en el hogar de Sofía. */
async function sumarAlHogar(nombre: string, email: string) {
  const r = await auth.register({ nombre, email, password: 'secreto123' });
  const inv = await household.invite(sola.householdId, sola.id, { email });
  await household.acceptInvitation(r.user.id, inv.codigo);
  return r.user;
}

describe('deleteAccount — confirmación', () => {
  it('exige la contraseña correcta', async () => {
    await expect(auth.deleteAccount(sola.id, { password: 'equivocada' })).rejects.toThrow(/no es correcta/);

    // No borró nada.
    expect(await User.findByPk(sola.id)).not.toBeNull();
  });
});

describe('deleteAccount — última persona del hogar', () => {
  it('borra la cuenta y el hogar entero', async () => {
    const resultado = await auth.deleteAccount(sola.id, { password: 'secreto123' });

    expect(resultado.hogarBorrado).toBe(true);
    expect(await User.findByPk(sola.id)).toBeNull();
    expect(await Household.findByPk(sola.householdId)).toBeNull();
  });

  it('se lleva la despensa, las ubicaciones y los productos', async () => {
    const producto = await Product.create({
      householdId: sola.householdId,
      nombre: 'Leche',
      unidad: 'litro',
    });
    await PantryItem.create({
      householdId: sola.householdId,
      productId: producto.id,
      cantidad: 2,
      cantidadMinima: 1,
    });

    await auth.deleteAccount(sola.id, { password: 'secreto123' });

    // Sin nadie en el hogar, nada de esto le sirve a nadie.
    expect(await Product.count({ where: { householdId: sola.householdId } })).toBe(0);
    expect(await PantryItem.count({ where: { householdId: sola.householdId } })).toBe(0);
    expect(await Location.count({ where: { householdId: sola.householdId } })).toBe(0);
  });
});

describe('deleteAccount — con más gente en el hogar', () => {
  it('el hogar y su despensa sobreviven', async () => {
    const juan = await sumarAlHogar('Juan', 'juan@vesta.dev');
    await Product.create({ householdId: sola.householdId, nombre: 'Leche', unidad: 'litro' });

    const resultado = await auth.deleteAccount(juan.id, { password: 'secreto123' });

    expect(resultado.hogarBorrado).toBe(false);
    expect(await Household.findByPk(sola.householdId)).not.toBeNull();
    expect(await Product.count({ where: { householdId: sola.householdId } })).toBe(1);
  });

  it('si se va quien administra, el rol pasa a la persona más antigua', async () => {
    const juan = await sumarAlHogar('Juan', 'juan@vesta.dev');
    await sumarAlHogar('Ana', 'ana@vesta.dev');

    const resultado = await auth.deleteAccount(sola.id, { password: 'secreto123' });

    // Sin esto el hogar quedaría sin nadie que pueda invitar ni sacar miembros.
    expect(resultado.nuevoAdministrador).toBe('Juan');
    expect((await User.findByPk(juan.id))?.rolHogar).toBe('owner');
  });

  it('si se va un miembro común, nadie cambia de rol', async () => {
    const juan = await sumarAlHogar('Juan', 'juan@vesta.dev');

    const resultado = await auth.deleteAccount(juan.id, { password: 'secreto123' });

    expect(resultado.nuevoAdministrador).toBeNull();
    expect((await User.findByPk(sola.id))?.rolHogar).toBe('owner');
  });

  it('el historial de movimientos queda, con el nombre de quien se fue', async () => {
    const juan = await sumarAlHogar('Juan', 'juan@vesta.dev');
    const { registrar } = await import('../activity.service.js');
    await registrar({
      householdId: sola.householdId,
      userId: juan.id,
      accion: 'stock_consumido',
      objeto: 'Leche',
      cantidad: 1,
    });

    await auth.deleteAccount(juan.id, { password: 'secreto123' });

    // El resto del hogar no tiene por qué perder el registro de su despensa.
    const movimientos = await ActivityLog.findAll({ where: { householdId: sola.householdId } });
    expect(movimientos).toHaveLength(1);
    expect(movimientos[0].actorNombre).toBe('Juan');
    expect(movimientos[0].userId).toBeNull();
  });
});
