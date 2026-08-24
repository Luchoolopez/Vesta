import { beforeEach, afterAll, describe, it, expect } from 'vitest';
import { fechaEn } from '../../utils/fecha.handle.js';
import { sequelize, Household, Location, Product, Recipe } from '../../models/index.js';
import * as alerts from '../alert.service.js';
import * as pantry from '../pantry.service.js';

let householdId: number;
let productId: number;
let locationId: number;

// `fechaEn` sale de utils/fecha.handle: cuenta en la zona del hogar. El helper
// que había acá usaba `toISOString()` (UTC), así que el test fallaba después de
// las 21:00 argentinas porque contaba un día de más.

beforeEach(async () => {
  await sequelize.sync({ force: true });
  const h = await Household.create({ nombre: 'Casa test' });
  householdId = h.id;
  const loc = await Location.create({ householdId, nombre: 'Heladera', icono: 'fridge' });
  locationId = loc.id;
  const p = await Product.create({ householdId, locationId, nombre: 'Yogur', unidad: 'unidad' });
  productId = p.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('alert.service', () => {
  it('sin nada que avisar, solo devuelve el tip', async () => {
    const { alertas, tip } = await alerts.list(householdId);
    expect(alertas).toHaveLength(0);
    expect(tip.length).toBeGreaterThan(0);
  });

  it('avisa de lo que está por vencer, con el plazo en palabras', async () => {
    await pantry.add(householdId, {
      productId,
      cantidad: 6,
      cantidadMinima: 1,
      fechaVencimiento: fechaEn(1),
    });

    const { alertas } = await alerts.list(householdId);
    expect(alertas).toHaveLength(1);
    expect(alertas[0].tipo).toBe('por_vencer');
    expect(alertas[0].titulo).toBe('Yogur por expirar');
    expect(alertas[0].descripcion).toContain('mañana');
  });

  it('avisa del stock bajo con los números reales', async () => {
    await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 4 });

    const { alertas } = await alerts.list(householdId);
    expect(alertas).toHaveLength(1);
    expect(alertas[0].tipo).toBe('stock_bajo');
    // El nombre va en el título y no como sujeto de un verbo, así no hay que
    // concordar en número con un nombre de producto arbitrario.
    expect(alertas[0].titulo).toBe('Yogur bajo el mínimo');
    expect(alertas[0].descripcion).toContain('1 de un mínimo de 4');
  });

  it('avisa de una receta solo si están TODOS los ingredientes', async () => {
    await pantry.add(householdId, { productId, cantidad: 5, cantidadMinima: 1 });
    await Recipe.create({
      householdId,
      titulo: 'Falta algo',
      ingredientes: ['Yogur', 'Granola'],
      pasos: ['Mezclar'],
      generadaPorIa: true,
    });

    expect((await alerts.list(householdId)).alertas).toHaveLength(0);

    await Recipe.create({
      householdId,
      titulo: 'Yogur solo',
      ingredientes: ['Yogur'],
      pasos: ['Servir'],
      generadaPorIa: true,
    });

    const { alertas } = await alerts.list(householdId);
    expect(alertas).toHaveLength(1);
    expect(alertas[0].tipo).toBe('receta');
    expect(alertas[0].descripcion).toContain('Yogur solo');
  });

  it('los ids son estables entre llamadas', async () => {
    await pantry.add(householdId, { productId, cantidad: 1, cantidadMinima: 4 });

    const primera = await alerts.list(householdId);
    const segunda = await alerts.list(householdId);
    expect(primera.alertas[0].id).toBe(segunda.alertas[0].id);
  });

  it('no mezcla alertas entre hogares', async () => {
    await pantry.add(householdId, { productId, cantidad: 0, cantidadMinima: 3 });
    const otro = await Household.create({ nombre: 'Otra casa' });
    expect((await alerts.list(otro.id)).alertas).toHaveLength(0);
  });
});
