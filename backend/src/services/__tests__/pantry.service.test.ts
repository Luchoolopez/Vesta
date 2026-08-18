import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import {
  sequelize,
  Household,
  Product,
  ShoppingListItem,
  ConsumptionLog,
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

const autoCount = () =>
  ShoppingListItem.count({ where: { householdId, origen: 'auto', comprado: false } });

describe('pantry.service — regla de sugerencia automática', () => {
  it('agregar con stock por encima del mínimo NO sugiere', async () => {
    await pantry.add(householdId, { productId, cantidad: 5, cantidadMinima: 2 });
    expect(await autoCount()).toBe(0);
  });

  it('quedarse justo en el mínimo NO sugiere', async () => {
    // El mínimo es el piso que se quiere mantener: estar en él ya está bien.
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 2 });
    await pantry.adjust(householdId, item.id, -1); // 3 → 2 (= mínimo)
    expect(await autoCount()).toBe(0);
  });

  it('bajar del mínimo crea la sugerencia auto y registra el consumo', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 2 });
    await pantry.adjust(householdId, item.id, -2); // 3 → 1 (< mínimo)
    expect(await autoCount()).toBe(1);
    expect(await ConsumptionLog.count({ where: { householdId } })).toBe(1);
  });

  it('no duplica la sugerencia si se sigue consumiendo', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 2 });
    await pantry.adjust(householdId, item.id, -2); // 1
    await pantry.adjust(householdId, item.id, -1); // 0
    expect(await autoCount()).toBe(1);
  });

  it('reponer hasta el mínimo elimina la sugerencia auto', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 2 });
    expect(await autoCount()).toBe(1);
    await pantry.adjust(householdId, item.id, +1); // 2 = mínimo → alcanza
    expect(await autoCount()).toBe(0);
  });

  it('NUNCA toca los ítems manual', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 2 });
    await ShoppingListItem.create({
      householdId,
      productId,
      nombre: 'Leche',
      cantidad: 1,
      comprado: false,
      origen: 'manual',
    });
    await pantry.adjust(householdId, item.id, -2); // 1 < mínimo → crea auto
    expect(await autoCount()).toBe(1);
    await pantry.adjust(householdId, item.id, +5); // elimina auto
    expect(await autoCount()).toBe(0);
    expect(await ShoppingListItem.count({ where: { householdId, origen: 'manual' } })).toBe(1);
  });

  it('no registra consumo al reponer (delta positivo)', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 5, cantidadMinima: 2 });
    await pantry.adjust(householdId, item.id, +3);
    expect(await ConsumptionLog.count({ where: { householdId } })).toBe(0);
  });

  it('la sugerencia propone comprar lo que falta para llegar al mínimo', async () => {
    // 1 en stock con mínimo 4 → hay que comprar 3.
    await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 4 });
    const sugerencia = await ShoppingListItem.findOne({ where: { householdId, origen: 'auto' } });
    expect(sugerencia?.cantidad).toBe(3);
  });

  it('la sugerencia nunca propone menos de 1', async () => {
    // Con mínimos fraccionados el redondeo podría dar 0; nunca debe proponer nada.
    await pantry.add(householdId, { productId, cantidad: 1.5, cantidadMinima: 2 });
    const sugerencia = await ShoppingListItem.findOne({ where: { householdId, origen: 'auto' } });
    expect(sugerencia!.cantidad).toBeGreaterThanOrEqual(1);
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

  it('editar el mínimo por encima del stock sugiere la compra', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 1 });
    expect(await autoCount()).toBe(0);
    await pantry.update(householdId, item.id, { cantidadMinima: 5 });
    expect(await autoCount()).toBe(1);
  });

  it('el stock nunca baja de 0', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 0 });
    const updated = await pantry.adjust(householdId, item.id, -5);
    expect(updated.cantidad).toBe(0);
  });
});
