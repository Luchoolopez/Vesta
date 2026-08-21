import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import {
  sequelize,
  Household,
  Location,
  Product,
  PantryItem,
  ShoppingList,
  ShoppingListItem,
} from '../../models/index.js';
import * as shopping from '../shopping.service.js';
import * as pantry from '../pantry.service.js';

let householdId: number;
let productId: number;
let listId: number;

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
  const lista = await shopping.createList(householdId, { nombre: 'Compras Semanales' });
  listId = lista.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('shopping.service — listas', () => {
  it('un hogar puede tener varias listas, cada una con sus ítems', async () => {
    const otra = await shopping.createList(householdId, { nombre: 'Asado del Domingo' });
    await shopping.addItem(householdId, listId, { nombre: 'Pan', cantidad: 1 });
    await shopping.addItem(householdId, otra.id, { nombre: 'Carbón', cantidad: 2 });

    const listas = await shopping.listLists(householdId);

    expect(listas).toHaveLength(2);
    expect(listas.map((l) => l.nombre)).toEqual(['Compras Semanales', 'Asado del Domingo']);
    expect(listas[0].items).toHaveLength(1);
    expect(listas[0].items![0].nombre).toBe('Pan');
    expect(listas[1].items![0].nombre).toBe('Carbón');
  });

  it('borrar una lista se lleva sus ítems y no toca las otras', async () => {
    const otra = await shopping.createList(householdId, { nombre: 'Asado' });
    await shopping.addItem(householdId, listId, { nombre: 'Pan', cantidad: 1 });
    await shopping.addItem(householdId, otra.id, { nombre: 'Carbón', cantidad: 2 });

    await shopping.removeList(householdId, listId);

    expect(await ShoppingList.count({ where: { householdId } })).toBe(1);
    const quedan = await ShoppingListItem.findAll({ where: { householdId } });
    expect(quedan).toHaveLength(1);
    expect(quedan[0].nombre).toBe('Carbón');
  });

  it('no se puede tocar una lista de otro hogar', async () => {
    const otro = await Household.create({ nombre: 'Otra casa' });
    await expect(shopping.updateList(otro.id, listId, { nombre: 'Hackeada' })).rejects.toThrow();
    await expect(shopping.removeList(otro.id, listId)).rejects.toThrow();
    await expect(
      shopping.addItem(otro.id, listId, { nombre: 'Pan', cantidad: 1 }),
    ).rejects.toThrow();
  });

  it('renombrar una lista conserva sus ítems', async () => {
    await shopping.addItem(householdId, listId, { nombre: 'Pan', cantidad: 1 });
    const renombrada = await shopping.updateList(householdId, listId, { nombre: 'Otra cosa' });

    expect(renombrada.nombre).toBe('Otra cosa');
    expect(await ShoppingListItem.count({ where: { listId } })).toBe(1);
  });
});

describe('shopping.service — sugerencias hacia una lista', () => {
  it('pasar una sugerencia crea el ítem en la lista elegida', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 3 });

    const item = await shopping.copySuggestion(householdId, listId, { productId, cantidad: 3 });

    expect(item.listId).toBe(listId);
    expect(item.nombre).toBe('Leche');
    expect(item.cantidad).toBe(3);
    // Se marca el origen para distinguirlo de lo tipeado a mano.
    expect(item.origen).toBe('auto');
  });

  it('no deja pasar dos veces el mismo producto', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 3 });
    await shopping.copySuggestion(householdId, listId, { productId, cantidad: 3 });

    await expect(
      shopping.copySuggestion(householdId, listId, { productId, cantidad: 3 }),
    ).rejects.toThrow();
  });

  it('rechaza un producto que no es del hogar', async () => {
    const otro = await Household.create({ nombre: 'Otra casa' });
    const ajeno = await Product.create({ householdId: otro.id, nombre: 'Ajeno' });

    await expect(
      shopping.copySuggestion(householdId, listId, { productId: ajeno.id, cantidad: 1 }),
    ).rejects.toThrow();
  });
});

describe('shopping.service — compra y reposición', () => {
  it('marca comprado y suma lo comprado al stock', async () => {
    const stock = await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 3 });
    const item = await shopping.copySuggestion(householdId, listId, { productId, cantidad: 3 });

    await shopping.purchase(householdId, item.id, { cantidad: 3, reponer: true });

    await item.reload();
    expect(item.comprado).toBe(true);
    await stock.reload();
    expect(stock.cantidad).toBe(3);
  });

  it('"solo tachar" no toca el stock', async () => {
    const stock = await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 2 });
    const item = await shopping.copySuggestion(householdId, listId, { productId, cantidad: 2 });

    await shopping.purchase(householdId, item.id, { reponer: false });

    await item.reload();
    expect(item.comprado).toBe(true);
    await stock.reload();
    expect(stock.cantidad).toBe(0);
  });

  it('marca si repuso, para poder mostrarlo en la lista', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 2 });
    const conStock = await shopping.copySuggestion(householdId, listId, { productId, cantidad: 2 });
    await shopping.purchase(householdId, conStock.id, { reponer: true });
    await conStock.reload();
    expect(conStock.repuesto).toBe(true);

    const soloTachar = await shopping.addItem(householdId, listId, { nombre: 'Pan', cantidad: 1 });
    await shopping.purchase(householdId, soloTachar.id, { reponer: false });
    await soloTachar.reload();
    expect(soloTachar.repuesto).toBe(false);
  });

  it('un ítem manual sin producto no rompe al reponer', async () => {
    const manual = await shopping.addItem(householdId, listId, {
      nombre: 'Servilletas',
      cantidad: 1,
    });

    await shopping.purchase(householdId, manual.id, { reponer: true });

    await manual.reload();
    expect(manual.comprado).toBe(true);
    // No se inventa un producto ni un stock.
    expect(await PantryItem.count({ where: { householdId } })).toBe(0);
  });

  it('repone aunque el producto no estuviera en la despensa', async () => {
    const item = await shopping.addItem(householdId, listId, { productId, cantidad: 4 });

    await shopping.purchase(householdId, item.id, { reponer: true });

    const stock = await PantryItem.findOne({ where: { householdId, productId } });
    expect(stock?.cantidad).toBe(4);
  });
});

describe('shopping.service — vaciar comprados', () => {
  it('borra solo los comprados de esa lista', async () => {
    const comprado = await shopping.addItem(householdId, listId, { nombre: 'Pan', cantidad: 1 });
    await shopping.purchase(householdId, comprado.id, { reponer: false });
    await shopping.addItem(householdId, listId, { nombre: 'Pendiente', cantidad: 1 });

    const eliminados = await shopping.clearPurchased(householdId, listId);

    expect(eliminados).toBe(1);
    const quedan = await ShoppingListItem.findAll({ where: { householdId } });
    expect(quedan).toHaveLength(1);
    expect(quedan[0].nombre).toBe('Pendiente');
  });

  it('no toca los comprados de otra lista', async () => {
    const otra = await shopping.createList(householdId, { nombre: 'Asado' });
    const enOtra = await shopping.addItem(householdId, otra.id, { nombre: 'Carbón', cantidad: 1 });
    await shopping.purchase(householdId, enOtra.id, { reponer: false });

    const eliminados = await shopping.clearPurchased(householdId, listId);

    expect(eliminados).toBe(0);
    expect(await ShoppingListItem.count({ where: { listId: otra.id } })).toBe(1);
  });
});
