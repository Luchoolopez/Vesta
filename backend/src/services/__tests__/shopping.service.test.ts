import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import {
  sequelize,
  Household,
  Location,
  Product,
  PantryItem,
  ShoppingListItem,
} from '../../models/index.js';
import * as shopping from '../shopping.service.js';
import * as pantry from '../pantry.service.js';

let householdId: number;
let productId: number;

beforeEach(async () => {
  await sequelize.sync({ force: true });
  const h = await Household.create({ nombre: 'Casa test' });
  householdId = h.id;
  const loc = await Location.create({ householdId, nombre: 'Heladera', icono: 'fridge' });
  const p = await Product.create({
    householdId,
    locationId: loc.id,
    nombre: 'Leche',
    unidad: 'litro',
  });
  productId = p.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('shopping.service.purchase', () => {
  it('marca comprado y suma lo comprado al stock', async () => {
    // 0 en stock con mínimo 3 → se sugiere comprar 3.
    const item = await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 3 });
    const sugerencia = await ShoppingListItem.findOne({ where: { householdId, origen: 'auto' } });
    expect(sugerencia?.cantidad).toBe(3);

    await shopping.purchase(householdId, sugerencia!.id, { cantidad: 3, reponer: true });

    await sugerencia!.reload();
    expect(sugerencia!.comprado).toBe(true);
    await item.reload();
    expect(item.cantidad).toBe(3);
  });

  it('"solo tachar" no toca el stock', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 2 });
    const sugerencia = await ShoppingListItem.findOne({ where: { householdId, origen: 'auto' } });

    await shopping.purchase(householdId, sugerencia!.id, { reponer: false });

    await sugerencia!.reload();
    expect(sugerencia!.comprado).toBe(true);
    await item.reload();
    expect(item.cantidad).toBe(0);
  });

  it('si lo comprado no alcanza el mínimo, vuelve a sugerirse', async () => {
    // Mínimo 5, compra solo 2 → sigue faltando.
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 5 });
    const sugerencia = await ShoppingListItem.findOne({ where: { householdId, origen: 'auto' } });

    await shopping.purchase(householdId, sugerencia!.id, { cantidad: 2, reponer: true });

    const pendientes = await ShoppingListItem.findAll({
      where: { householdId, origen: 'auto', comprado: false },
    });
    expect(pendientes).toHaveLength(1);
    // Faltan 3 para llegar al mínimo.
    expect(pendientes[0].cantidad).toBe(3);
  });

  it('comprar de más no deja sugerencias pendientes', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 2 });
    const sugerencia = await ShoppingListItem.findOne({ where: { householdId, origen: 'auto' } });

    await shopping.purchase(householdId, sugerencia!.id, { cantidad: 10, reponer: true });

    const pendientes = await ShoppingListItem.count({
      where: { householdId, origen: 'auto', comprado: false },
    });
    expect(pendientes).toBe(0);
  });

  it('marca si repuso, para poder mostrarlo en la lista', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 2 });
    const conStock = await ShoppingListItem.findOne({ where: { householdId, origen: 'auto' } });
    await shopping.purchase(householdId, conStock!.id, { reponer: true });
    await conStock!.reload();
    expect(conStock!.repuesto).toBe(true);

    const soloTachar = await shopping.addManual(householdId, { nombre: 'Pan', cantidad: 1 });
    await shopping.purchase(householdId, soloTachar.id, { reponer: false });
    await soloTachar.reload();
    expect(soloTachar.repuesto).toBe(false);
  });

  it('vaciar comprados borra solo los comprados', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 2 });
    const auto = await ShoppingListItem.findOne({ where: { householdId, origen: 'auto' } });
    await shopping.purchase(householdId, auto!.id, { reponer: false });
    await shopping.addManual(householdId, { nombre: 'Pendiente', cantidad: 1 });

    const eliminados = await shopping.clearPurchased(householdId);

    expect(eliminados).toBe(1);
    const quedan = await ShoppingListItem.findAll({ where: { householdId } });
    expect(quedan).toHaveLength(1);
    expect(quedan[0].nombre).toBe('Pendiente');
  });

  it('un ítem manual sin producto no rompe al reponer', async () => {
    const manual = await shopping.addManual(householdId, { nombre: 'Servilletas', cantidad: 1 });

    await shopping.purchase(householdId, manual.id, { reponer: true });

    await manual.reload();
    expect(manual.comprado).toBe(true);
    // No se inventa un producto ni un stock.
    expect(await PantryItem.count({ where: { householdId } })).toBe(0);
  });
});
