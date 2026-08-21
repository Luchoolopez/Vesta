import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import { sequelize, Household, Location, Product, PantryItem } from '../../models/index.js';
import * as suggestions from '../suggestion.service.js';
import * as shopping from '../shopping.service.js';
import * as pantry from '../pantry.service.js';

let householdId: number;
let productId: number;
let locationId: number;

/** `YYYY-MM-DD` de hoy más `dias`, como guarda las fechas el DATEONLY. */
function fechaEn(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

beforeEach(async () => {
  await sequelize.sync({ force: true });
  const h = await Household.create({ nombre: 'Casa test' });
  householdId = h.id;
  const loc = await Location.create({ householdId, nombre: 'Heladera', icono: 'fridge' });
  locationId = loc.id;
  const p = await Product.create({ householdId, locationId, nombre: 'Leche', unidad: 'litro' });
  productId = p.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('suggestion.service — por stock bajo', () => {
  it('stock por encima del mínimo NO sugiere', async () => {
    await pantry.add(householdId, { productId, cantidad: 5, cantidadMinima: 2 });
    expect(await suggestions.list(householdId)).toHaveLength(0);
  });

  it('quedarse justo en el mínimo NO sugiere', async () => {
    // El mínimo es el piso que se quiere mantener: estar en él ya está bien.
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 2 });
    await pantry.adjust(householdId, item.id, -1); // 3 → 2 (= mínimo)
    expect(await suggestions.list(householdId)).toHaveLength(0);
  });

  it('bajar del mínimo sugiere el producto', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 2 });
    await pantry.adjust(householdId, item.id, -2); // 3 → 1 (< mínimo)

    const result = await suggestions.list(householdId);
    expect(result).toHaveLength(1);
    expect(result[0].motivo).toBe('stock_bajo');
    expect(result[0].nombre).toBe('Leche');
  });

  it('propone comprar lo que falta para llegar al mínimo', async () => {
    // 1 en stock con mínimo 4 → hay que comprar 3.
    await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 4 });
    const [sugerencia] = await suggestions.list(householdId);
    expect(sugerencia.cantidadSugerida).toBe(3);
  });

  it('nunca propone menos de 1', async () => {
    // Con mínimos fraccionados el redondeo podría dar 0.
    await pantry.add(householdId, { productId, cantidad: 1.5, cantidadMinima: 2 });
    const [sugerencia] = await suggestions.list(householdId);
    expect(sugerencia.cantidadSugerida).toBeGreaterThanOrEqual(1);
  });

  it('reponer hasta el mínimo la hace desaparecer sola', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 2 });
    expect(await suggestions.list(householdId)).toHaveLength(1);

    await pantry.adjust(householdId, item.id, +1); // 2 = mínimo → alcanza
    expect(await suggestions.list(householdId)).toHaveLength(0);
  });

  it('subir el mínimo por encima del stock la hace aparecer', async () => {
    const item = await pantry.add(householdId, { productId, cantidad: 3, cantidadMinima: 1 });
    expect(await suggestions.list(householdId)).toHaveLength(0);

    await pantry.update(householdId, item.id, { cantidadMinima: 5 });
    expect(await suggestions.list(householdId)).toHaveLength(1);
  });
});

describe('suggestion.service — por vencimiento', () => {
  it('sugiere lo que vence dentro de la ventana, aunque el stock alcance', async () => {
    await pantry.add(householdId, {
      productId,
      cantidad: 10,
      cantidadMinima: 1,
      fechaVencimiento: fechaEn(3),
    });

    const result = await suggestions.list(householdId);
    expect(result).toHaveLength(1);
    expect(result[0].motivo).toBe('por_vencer');
  });

  it('NO sugiere lo que vence más allá de la ventana', async () => {
    await pantry.add(householdId, {
      productId,
      cantidad: 10,
      cantidadMinima: 1,
      fechaVencimiento: fechaEn(suggestions.DIAS_POR_VENCER + 5),
    });
    expect(await suggestions.list(householdId)).toHaveLength(0);
  });

  it('NO sugiere lo que ya venció', async () => {
    // Vencido no es "por vencer"; si no, quedaría sugerido para siempre.
    await pantry.add(householdId, {
      productId,
      cantidad: 10,
      cantidadMinima: 1,
      fechaVencimiento: fechaEn(-3),
    });
    expect(await suggestions.list(householdId)).toHaveLength(0);
  });

  it('si vence Y falta stock, gana "por vencer" (tiene fecha límite)', async () => {
    await pantry.add(householdId, {
      productId,
      cantidad: 0,
      cantidadMinima: 5,
      fechaVencimiento: fechaEn(2),
    });

    const result = await suggestions.list(householdId);
    expect(result).toHaveLength(1);
    expect(result[0].motivo).toBe('por_vencer');
    // Sigue proponiendo lo que falta para el mínimo.
    expect(result[0].cantidadSugerida).toBe(5);
  });

  it('lo que vence primero va arriba', async () => {
    const otro = await Product.create({ householdId, locationId, nombre: 'Yogur' });
    await pantry.add(householdId, {
      productId,
      cantidad: 5,
      cantidadMinima: 1,
      fechaVencimiento: fechaEn(5),
    });
    await pantry.add(householdId, {
      productId: otro.id,
      cantidad: 5,
      cantidadMinima: 1,
      fechaVencimiento: fechaEn(1),
    });

    const result = await suggestions.list(householdId);
    expect(result.map((s) => s.nombre)).toEqual(['Yogur', 'Leche']);
  });
});

describe('suggestion.service — sin duplicar lo que ya está en una lista', () => {
  it('no sugiere un producto que ya está pendiente en una lista', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 3 });
    expect(await suggestions.list(householdId)).toHaveLength(1);

    const lista = await shopping.createList(householdId, { nombre: 'Semanal' });
    await shopping.copySuggestion(householdId, lista.id, { productId, cantidad: 3 });

    expect(await suggestions.list(householdId)).toHaveLength(0);
  });

  it('vuelve a sugerirlo si el ítem se marcó comprado pero el stock sigue bajo', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 5 });
    const lista = await shopping.createList(householdId, { nombre: 'Semanal' });
    const item = await shopping.copySuggestion(householdId, lista.id, { productId, cantidad: 5 });

    // Compra parcial: repone 2 de los 5 que faltaban.
    await shopping.purchase(householdId, item.id, { cantidad: 2, reponer: true });

    const result = await suggestions.list(householdId);
    expect(result).toHaveLength(1);
    expect(result[0].cantidadSugerida).toBe(3);
  });

  it('comprar de más deja la tarjeta vacía', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 2 });
    const lista = await shopping.createList(householdId, { nombre: 'Semanal' });
    const item = await shopping.copySuggestion(householdId, lista.id, { productId, cantidad: 2 });

    await shopping.purchase(householdId, item.id, { cantidad: 10, reponer: true });

    expect(await suggestions.list(householdId)).toHaveLength(0);
  });

  it('las sugerencias no se mezclan entre hogares', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 3 });
    const otro = await Household.create({ nombre: 'Otra casa' });
    expect(await suggestions.list(otro.id)).toHaveLength(0);
  });

  it('un producto sin fila de despensa no aparece', async () => {
    // El catálogo tiene "Leche" pero nadie la cargó al stock.
    expect(await PantryItem.count({ where: { householdId } })).toBe(0);
    expect(await suggestions.list(householdId)).toHaveLength(0);
  });
});
