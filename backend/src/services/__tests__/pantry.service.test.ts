import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import {
  sequelize,
  Household,
  Product,
  ConsumptionLog,
  Location,
  PantryItem,
} from '../../models/index.js';
import * as pantry from '../pantry.service.js';

let householdId: number;
let productId: number;

beforeEach(async () => {
  await sequelize.sync({ force: true }); // DB limpia por test
  const h = await Household.create({ nombre: 'Casa test' });
  householdId = h.id;
  const p = await Product.create({ householdId, nombre: 'Leche', unidad: 'litro' });
  productId = p.id;
});

afterAll(async () => {
  await sequelize.close();
});

// La regla de "qué comprar" ya no vive acá: se calcula al leer, en
// suggestion.service (ver su test). Este archivo cubre el stock y el historial.
describe('pantry.service — stock e historial de consumo', () => {
  it('devuelve el producto dentro del JSON al agregar a la despensa', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 2 });

    // Sequelize serializa solo `dataValues`: si el producto se asignara como
    // propiedad suelta, `res.json(item)` lo dejaría afuera.
    const json = item.toJSON() as Record<string, unknown>;
    expect(json.product).toMatchObject({ id: productId, nombre: 'Leche' });
  });

  it('bajar la cantidad registra el consumo', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 2 });
    await pantry.adjust(householdId, item.id, -2);
    expect(await ConsumptionLog.count({ where: { householdId } })).toBe(1);
  });

  it('no registra consumo al reponer (delta positivo)', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 5, cantidadMinima: 2 });
    await pantry.adjust(householdId, item.id, +3);
    expect(await ConsumptionLog.count({ where: { householdId } })).toBe(0);
  });

  it('editar la cantidad hacia abajo también registra consumo', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 5, cantidadMinima: 1 });
    await pantry.update(householdId, item.id, { cantidad: 2 });

    const logs = await ConsumptionLog.findAll({ where: { householdId } });
    expect(logs).toHaveLength(1);
    expect(logs[0].cantidad).toBe(3);
  });

  it('editar hacia arriba NO registra consumo', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 2, cantidadMinima: 1 });
    await pantry.update(householdId, item.id, { cantidad: 6 });
    expect(await ConsumptionLog.count({ where: { householdId } })).toBe(0);
  });

  it('el stock nunca baja de 0', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 0 });
    const updated = await pantry.adjust(householdId, item.id, -5);
    expect(updated.cantidad).toBe(0);
  });

  it('no deja agregar dos veces el mismo producto a la despensa', async () => {
    await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 0 });
    await expect(
      pantry.add(householdId, { productId, cantidad: 2, cantidadMinima: 0 }),
    ).rejects.toThrow();
  });
});

describe('pantry.addMany (alta rápida del registro)', () => {
  it('crea cada producto en la ubicación de su tipo y no duplica los que ya existían', async () => {
    const heladera = await Location.create({ householdId, nombre: 'Heladera', icono: 'fridge', orden: 1 });
    const almacen = await Location.create({ householdId, nombre: 'Almacén', icono: 'pantry', orden: 2 });
    const otros = await Location.create({ householdId, nombre: 'Otros', icono: 'other', orden: 3 });

    const r = await pantry.addMany(householdId, {
      items: [
        { nombre: 'Arroz', cantidad: 1, unidad: 'unidad', ubicacion: 'pantry' },
        { nombre: 'Yogur', cantidad: 1, unidad: 'unidad', ubicacion: 'fridge' },
        { nombre: 'Mostaza', cantidad: 1, unidad: 'unidad' },
        // "Leche" ya está en el catálogo (lo crea el beforeEach): no se duplica.
        { nombre: 'leche', cantidad: 2, unidad: 'unidad', ubicacion: 'fridge' },
      ],
    });

    expect(r.productosCreados).toBe(3);
    expect(await Product.count({ where: { householdId } })).toBe(4);

    const ubicacion = async (nombre: string) =>
      (await Product.findOne({ where: { householdId, nombre } }))?.locationId;
    expect(await ubicacion('Arroz')).toBe(almacen.id);
    expect(await ubicacion('Yogur')).toBe(heladera.id);
    expect(await ubicacion('Mostaza')).toBe(otros.id); // sin tipo → "Otros"

    const leche = await Product.findOne({ where: { householdId, nombre: 'Leche' } });
    const stock = await PantryItem.findOne({ where: { productId: leche!.id } });
    expect(stock?.cantidad).toBe(2);
  });
});
