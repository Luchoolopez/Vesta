import { beforeEach, afterAll, describe, it, expect, vi } from 'vitest';

// Mock del cliente de IA: los tests NUNCA pegan a Gemini real.
vi.mock('../ai.service.js', () => ({
  generateRecipes: vi.fn(),
  generateMealPlan: vi.fn(),
  generateMealSteps: vi.fn(),
  generateMealSwap: vi.fn(),
}));

import {
  sequelize,
  Household,
  User,
  Product,
  PantryItem,
  MealPlan,
  MealPlanMeal,
  ShoppingList,
  ShoppingListItem,
  ConsumptionLog,
} from '../../models/index.js';
import * as ai from '../ai.service.js';
import * as diet from '../diet.service.js';
import type { NutritionProfileInput, MealAiDTO } from '../../validations/diet.validation.js';
import type { Momento } from '../../models/MealPlanMeal.model.js';

const mockedPlan = vi.mocked(ai.generateMealPlan);
const mockedSteps = vi.mocked(ai.generateMealSteps);
const mockedSwap = vi.mocked(ai.generateMealSwap);

let householdId: number;
let userId: number;

const perfil: NutritionProfileInput = {
  sexo: 'femenino',
  edad: 30,
  alturaCm: 165,
  pesoKg: 70,
  actividad: 'ligera',
  objetivo: 'bajar',
  comidasPorDia: 3,
  noLeGustan: ['Pescado'],
  restricciones: ['Sin TACC'],
};

async function addStock(
  nombre: string,
  cantidad = 1,
  unidad: 'unidad' | 'paquete' | 'litro' | 'kg' = 'unidad',
) {
  const p = await Product.create({ householdId, nombre, unidad });
  return PantryItem.create({ householdId, productId: p.id, cantidad, cantidadMinima: 0 });
}

async function stockDe(item: PantryItem) {
  return (await PantryItem.findByPk(item.id))!.cantidad;
}

/** Una semana completa: el mismo menú los 7 días. */
function semana(momentos: Momento[] = ['desayuno', 'almuerzo', 'cena']): MealAiDTO[] {
  const menu: Record<string, MealAiDTO['ingredientes']> = {
    desayuno: [
      { nombre: 'Avena', cantidad: 40, unidad: 'g' },
      { nombre: 'Leche', cantidad: 200, unidad: 'ml' },
    ],
    almuerzo: [
      { nombre: 'Pechuga de pollo', cantidad: 150, unidad: 'g' },
      { nombre: 'Arroz', cantidad: 60, unidad: 'g' },
      { nombre: 'Sal', cantidad: 1, unidad: 'cdita' },
    ],
    merienda: [{ nombre: 'Yogur', cantidad: 1, unidad: 'unidad' }],
    cena: [
      { nombre: 'Huevos', cantidad: 2, unidad: 'unidad' },
      { nombre: 'Tomate', cantidad: 1, unidad: 'unidad' },
    ],
  };

  return Array.from({ length: 7 }, (_, dia) =>
    momentos.map((momento) => ({
      dia,
      momento,
      titulo: `${momento} ${dia}`,
      descripcion: 'Rico',
      ingredientes: menu[momento],
      calorias: 500,
      proteinasG: 30,
      carbohidratosG: 50,
      grasasG: 15,
      tiempoMinutos: 20,
    })),
  ).flat();
}

beforeEach(async () => {
  await sequelize.sync({ force: true });
  const h = await Household.create({ nombre: 'Casa test' });
  householdId = h.id;
  const u = await User.create({
    householdId,
    email: 'dieta@test.com',
    passwordHash: 'x',
    nombre: 'Test',
  });
  userId = u.id;
  mockedPlan.mockReset();
  mockedSteps.mockReset();
});

afterAll(async () => {
  await sequelize.close();
});

describe('perfil nutricional', () => {
  it('guarda el perfil con las calorías calculadas por el backend', async () => {
    const guardado = await diet.saveProfile(userId, perfil);
    expect(guardado.caloriasObjetivo).toBe(guardado.calculo.calorias);
    expect(guardado.caloriasObjetivo).toBeGreaterThanOrEqual(1200);

    // Actualizar no crea otro perfil.
    const otra = await diet.saveProfile(userId, { ...perfil, objetivo: 'mantener' });
    expect(otra.id).toBe(guardado.id);
    expect(otra.caloriasObjetivo).toBeGreaterThan(guardado.caloriasObjetivo);
  });

  it('sin perfil devuelve null', async () => {
    expect(await diet.getProfile(userId)).toBeNull();
  });
});

describe('generatePlan', () => {
  it('sin perfil no llama a la IA y falla con 400', async () => {
    await expect(diet.generatePlan(userId, householdId)).rejects.toMatchObject({ statusCode: 400 });
    expect(mockedPlan).not.toHaveBeenCalled();
  });

  it('le pasa a la IA el perfil, las comidas del día y la despensa', async () => {
    await diet.saveProfile(userId, perfil);
    await addStock('Avena');
    await addStock('Ajo', 0); // sin stock → no va
    mockedPlan.mockResolvedValue(semana());

    await diet.generatePlan(userId, householdId);

    const pedido = mockedPlan.mock.calls[0][0];
    expect(pedido.momentos).toEqual(['desayuno', 'almuerzo', 'cena']);
    expect(pedido.noLeGustan).toEqual(['Pescado']);
    expect(pedido.restricciones).toEqual(['Sin TACC']);
    expect(pedido.despensa).toContain('Avena');
    expect(pedido.despensa).not.toContain('Ajo');
  });

  it('con 4 comidas pide también la merienda', async () => {
    await diet.saveProfile(userId, { ...perfil, comidasPorDia: 4 });
    mockedPlan.mockResolvedValue(semana(['desayuno', 'almuerzo', 'merienda', 'cena']));

    const plan = await diet.generatePlan(userId, householdId);
    expect(mockedPlan.mock.calls[0][0].momentos).toContain('merienda');
    expect(plan?.comidas).toHaveLength(28);
  });

  it('guarda 7 días ordenados y reemplaza el plan anterior', async () => {
    await diet.saveProfile(userId, perfil);
    mockedPlan.mockResolvedValue(semana());

    await diet.generatePlan(userId, householdId);
    const plan = await diet.generatePlan(userId, householdId);

    expect(await MealPlan.count({ where: { userId } })).toBe(1);
    expect(await MealPlanMeal.count()).toBe(21);
    expect(plan?.vigente).toBe(true);
    expect(plan?.comidas[0]).toMatchObject({ dia: 0, momento: 'desayuno' });
    expect(plan?.comidas[1]).toMatchObject({ dia: 0, momento: 'almuerzo' });
    expect(plan?.comidas[2]).toMatchObject({ dia: 0, momento: 'cena' });
  });

  it('si la IA falla, conserva el plan anterior', async () => {
    await diet.saveProfile(userId, perfil);
    mockedPlan.mockResolvedValueOnce(semana());
    const primero = await diet.generatePlan(userId, householdId);

    mockedPlan.mockRejectedValueOnce(new Error('IA caída'));
    await expect(diet.generatePlan(userId, householdId)).rejects.toThrow();

    const actual = await diet.getPlan(userId, householdId);
    expect(actual?.id).toBe(primero?.id);
  });
});

describe('compras del plan', () => {
  beforeEach(async () => {
    await diet.saveProfile(userId, perfil);
    mockedPlan.mockResolvedValue(semana());
  });

  it('suma la semana, descuenta la despensa y no pide básicos', async () => {
    await addStock('Avena');
    await addStock('Huevo');
    await diet.generatePlan(userId, householdId);

    const { faltantes } = await diet.getShopping(userId, householdId);
    const nombres = faltantes.map((f) => f.nombre);

    expect(nombres).not.toContain('Avena'); // está en la despensa
    expect(nombres).not.toContain('Huevos'); // "Huevo" en despensa cubre "Huevos"
    expect(nombres).not.toContain('Sal'); // básico

    const pollo = faltantes.find((f) => f.nombre === 'Pechuga de pollo');
    expect(pollo?.cantidadTexto).toBe('1,1 kg'); // 150 g × 7 = 1050 g
    expect(pollo?.comidas).toBe(7);
    expect(pollo?.textoLista).toBe('Pechuga de pollo (1,1 kg)');

    const leche = faltantes.find((f) => f.nombre === 'Leche');
    expect(leche?.cantidadTexto).toBe('1,4 l');
  });

  it('el resumen del plan cuenta ingredientes faltantes por comida', async () => {
    await addStock('Avena');
    const plan = await diet.generatePlan(userId, householdId);
    const desayuno = plan!.comidas[0];
    expect(desayuno.ingredientesTotal).toBe(2);
    expect(desayuno.ingredientesFaltantes).toBe(1); // falta la leche
    expect(plan!.faltantes).toBe(5); // leche, pollo, arroz, huevos, tomate
  });

  it('agrega a la lista sin duplicar y marca lo que ya está anotado', async () => {
    await diet.generatePlan(userId, householdId);
    const lista = await ShoppingList.create({ householdId, nombre: 'Súper' });

    const r1 = await diet.addShopping(householdId, {
      listId: lista.id,
      nombres: ['Pechuga de pollo (1,1 kg)', 'Arroz (420 g)'],
    });
    const r2 = await diet.addShopping(householdId, {
      listId: lista.id,
      nombres: ['Pechuga de pollo (1,1 kg)'],
    });

    expect(r1.agregados).toBe(2);
    expect(r2.agregados).toBe(0);
    expect(await ShoppingListItem.count({ where: { listId: lista.id } })).toBe(2);

    const { faltantes } = await diet.getShopping(userId, householdId);
    expect(faltantes.find((f) => f.nombre === 'Pechuga de pollo')?.enLista).toBe(true);
    expect(faltantes.find((f) => f.nombre === 'Tomate')?.enLista).toBe(false);
  });

  it('no deja agregar a la lista de otro hogar', async () => {
    const otro = await Household.create({ nombre: 'Otra casa' });
    const ajena = await ShoppingList.create({ householdId: otro.id, nombre: 'Ajena' });
    await expect(
      diet.addShopping(householdId, { listId: ajena.id, nombres: ['Arroz'] }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('comidas', () => {
  beforeEach(async () => {
    await diet.saveProfile(userId, perfil);
    mockedPlan.mockResolvedValue(semana());
  });

  it('pide los pasos una sola vez y los guarda', async () => {
    const plan = await diet.generatePlan(userId, householdId);
    const id = plan!.comidas[0].id;
    mockedSteps.mockResolvedValue(['Hervir la leche', 'Agregar la avena']);

    const primera = await diet.generateMealSteps(userId, householdId, id);
    const segunda = await diet.generateMealSteps(userId, householdId, id);

    expect(primera.pasos).toEqual(['Hervir la leche', 'Agregar la avena']);
    expect(segunda.pasos).toEqual(primera.pasos);
    expect(mockedSteps).toHaveBeenCalledOnce();
  });

  it('marca una comida como hecha', async () => {
    const plan = await diet.generatePlan(userId, householdId);
    const id = plan!.comidas[0].id;

    const hecha = await diet.updateMeal(userId, householdId, id, { completada: true });
    expect(hecha.completada).toBe(true);
  });

  it('no deja ver comidas del plan de otra persona', async () => {
    const plan = await diet.generatePlan(userId, householdId);
    const otra = await User.create({
      householdId,
      email: 'otra@test.com',
      passwordHash: 'x',
      nombre: 'Otra',
    });

    await expect(diet.getMeal(otra.id, householdId, plan!.comidas[0].id)).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});

describe('semanaParaGenerar', () => {
  it('de lunes a viernes arma la semana en curso', () => {
    expect(diet.semanaParaGenerar('2026-11-30')).toBe('2026-11-30'); // lunes
    expect(diet.semanaParaGenerar('2026-12-04')).toBe('2026-11-30'); // viernes
  });

  it('el fin de semana arma la que viene', () => {
    expect(diet.semanaParaGenerar('2026-12-05')).toBe('2026-12-07'); // sábado
    expect(diet.semanaParaGenerar('2026-12-06')).toBe('2026-12-07'); // domingo
  });
});

describe('lunesDe', () => {
  it('devuelve el lunes de la semana', () => {
    expect(diet.lunesDe('2026-12-03')).toBe('2026-11-30'); // jueves
    expect(diet.lunesDe('2026-11-30')).toBe('2026-11-30'); // lunes
    expect(diet.lunesDe('2026-12-06')).toBe('2026-11-30'); // domingo
  });
});

describe('marcar una comida descuenta de la Alacena', () => {
  beforeEach(async () => {
    await diet.saveProfile(userId, perfil);
    mockedPlan.mockResolvedValue(semana());
  });

  /** La cena del lunes usa 2 huevos y 1 tomate; el desayuno, 40 g de avena y 200 ml de leche. */
  async function comida(momento: 'desayuno' | 'cena') {
    const plan = await diet.generatePlan(userId, householdId);
    return plan!.comidas.find((c) => c.dia === 0 && c.momento === momento)!.id;
  }

  it('descuenta lo que se puede convertir y avisa lo que no', async () => {
    const huevos = await addStock('Huevo', 6);
    const leche = await addStock('Leche', 1, 'litro');
    const avena = await addStock('Avena', 1, 'paquete'); // gramos vs paquete: no se adivina

    const r1 = await diet.updateMeal(userId, householdId, await comida('cena'), { completada: true });
    expect(await stockDe(huevos)).toBe(4);
    expect(r1.stock.accion).toBe('descontado');
    expect(r1.stock.productos).toContainEqual({ nombre: 'Huevo', cantidadTexto: '2 unidades' });

    const r2 = await diet.updateMeal(userId, householdId, await comida('desayuno'), { completada: true });
    expect(await stockDe(leche)).toBe(0.8); // 200 ml de 1 litro
    expect(await stockDe(avena)).toBe(1); // no se tocó
    expect(r2.stock.revisar).toEqual(['Avena']);
    expect(r2).not.toHaveProperty('descontado'); // es interno
  });

  it('registra el consumo y lo borra al destildar, devolviendo el stock', async () => {
    const huevos = await addStock('Huevo', 6);
    const tomate = await addStock('Tomate', 3);
    const id = await comida('cena');

    await diet.updateMeal(userId, householdId, id, { completada: true });
    expect(await ConsumptionLog.count({ where: { householdId } })).toBe(2);

    const r = await diet.updateMeal(userId, householdId, id, { completada: false });
    expect(r.stock.accion).toBe('devuelto');
    expect(await stockDe(huevos)).toBe(6);
    expect(await stockDe(tomate)).toBe(3);
    expect(await ConsumptionLog.count({ where: { householdId } })).toBe(0);
  });

  it('marcar dos veces no descuenta dos veces', async () => {
    const huevos = await addStock('Huevo', 6);
    const id = await comida('cena');

    await diet.updateMeal(userId, householdId, id, { completada: true });
    const r = await diet.updateMeal(userId, householdId, id, { completada: true });
    expect(r.stock.accion).toBe('ninguno');
    expect(await stockDe(huevos)).toBe(4);
  });

  it('nunca deja stock negativo, y devuelve solo lo que descontó', async () => {
    const huevos = await addStock('Huevo', 1); // la receta pide 2
    const id = await comida('cena');

    await diet.updateMeal(userId, householdId, id, { completada: true });
    expect(await stockDe(huevos)).toBe(0);

    await diet.updateMeal(userId, householdId, id, { completada: false });
    expect(await stockDe(huevos)).toBe(1);
  });

  it('si no hay nada en la Alacena, solo marca la comida', async () => {
    const id = await comida('cena');
    const r = await diet.updateMeal(userId, householdId, id, { completada: true });
    expect(r.completada).toBe(true);
    expect(r.stock).toEqual({ accion: 'ninguno', productos: [], revisar: [] });
  });
});

describe('porciones (cocinar para varias personas)', () => {
  beforeEach(() => {
    mockedPlan.mockResolvedValue(semana());
  });

  it('multiplica la lista de compras, no las calorías', async () => {
    await diet.saveProfile(userId, { ...perfil, porciones: 3 });
    const plan = await diet.generatePlan(userId, householdId);

    expect(plan?.porciones).toBe(3);
    expect(plan?.comidas[1].calorias).toBe(500); // por persona, igual que con 1

    const { faltantes, porciones } = await diet.getShopping(userId, householdId);
    expect(porciones).toBe(3);
    const pollo = faltantes.find((f) => f.nombre === 'Pechuga de pollo');
    expect(pollo?.cantidadTexto).toBe('3,2 kg'); // 150 g × 7 días × 3 personas
  });

  it('muestra los ingredientes de la comida para todas las porciones', async () => {
    await diet.saveProfile(userId, { ...perfil, porciones: 2 });
    const plan = await diet.generatePlan(userId, householdId);
    const cena = plan!.comidas.find((c) => c.dia === 0 && c.momento === 'cena')!;

    const detalle = await diet.getMeal(userId, householdId, cena.id);
    expect(detalle.porciones).toBe(2);
    expect(detalle.ingredientes.find((i) => i.nombre === 'Huevos')?.cantidadTexto).toBe('4 unidades');
    expect(detalle).not.toHaveProperty('pasosPorciones');
  });

  it('pide la receta otra vez si cambian las porciones', async () => {
    await diet.saveProfile(userId, perfil);
    const plan = await diet.generatePlan(userId, householdId);
    const id = plan!.comidas[0].id;
    mockedSteps.mockResolvedValue(['Paso']);

    await diet.generateMealSteps(userId, householdId, id);
    await diet.generateMealSteps(userId, householdId, id); // misma porción: no repite
    expect(mockedSteps).toHaveBeenCalledTimes(1);

    await diet.saveProfile(userId, { ...perfil, porciones: 4 });
    await diet.generateMealSteps(userId, householdId, id);
    expect(mockedSteps).toHaveBeenCalledTimes(2);
    const pedido = mockedSteps.mock.calls[1][0];
    expect(pedido.porciones).toBe(4);
    expect(pedido.ingredientes.find((i) => i.nombre === 'Avena')?.cantidad).toBe(160); // 40 g × 4
  });

  it('al marcar la comida descuenta lo de todas las porciones', async () => {
    await diet.saveProfile(userId, { ...perfil, porciones: 2 });
    const plan = await diet.generatePlan(userId, householdId);
    const cena = plan!.comidas.find((c) => c.dia === 0 && c.momento === 'cena')!;
    const huevos = await addStock('Huevo', 6);

    await diet.updateMeal(userId, householdId, cena.id, { completada: true });
    expect(await stockDe(huevos)).toBe(2); // 2 huevos × 2 personas
  });
});

describe('cambiar una comida', () => {
  const nueva = {
    dia: 0,
    momento: 'cena' as const,
    titulo: 'Wok de verduras con huevo',
    descripcion: 'Rápido y liviano',
    ingredientes: [{ nombre: 'Zapallito', cantidad: 1, unidad: 'unidad' }],
    calorias: 510,
    proteinasG: 28,
    carbohidratosG: 40,
    grasasG: 18,
    tiempoMinutos: 15,
  };

  beforeEach(async () => {
    mockedSwap.mockReset();
    mockedSwap.mockResolvedValue(nueva);
    await diet.saveProfile(userId, perfil);
    mockedPlan.mockResolvedValue(semana());
  });

  async function cenaDelLunes() {
    const plan = await diet.generatePlan(userId, householdId);
    return plan!.comidas.find((c) => c.dia === 0 && c.momento === 'cena')!;
  }

  it('la reemplaza en el mismo lugar, con las mismas calorías y sin receta', async () => {
    const cena = await cenaDelLunes();
    const r = await diet.swapMeal(userId, householdId, cena.id, { preferencia: 'rapida' });

    expect(r.id).toBe(cena.id);
    expect(r.titulo).toBe('Wok de verduras con huevo');
    expect(r.pasos).toBeNull();

    const pedido = mockedSwap.mock.calls[0][0];
    expect(pedido.calorias).toBe(cena.calorias);
    expect(pedido.preferencia).toBe('rapida');
    expect(pedido.restricciones).toEqual(['Sin TACC']);
    expect(pedido.otrosPlatos).toHaveLength(20); // los otros 20 platos de la semana
    expect(pedido.otrosPlatos).not.toContain(cena.titulo);
  });

  it('después del cambio, la receta se vuelve a pedir', async () => {
    const cena = await cenaDelLunes();
    mockedSteps.mockResolvedValue(['Paso viejo']);
    await diet.generateMealSteps(userId, householdId, cena.id);

    await diet.swapMeal(userId, householdId, cena.id, {});
    mockedSteps.mockResolvedValue(['Paso nuevo']);
    const r = await diet.generateMealSteps(userId, householdId, cena.id);
    expect(r.pasos).toEqual(['Paso nuevo']);
  });

  it('no deja cambiar una comida ya marcada como hecha', async () => {
    const cena = await cenaDelLunes();
    await diet.updateMeal(userId, householdId, cena.id, { completada: true });

    await expect(diet.swapMeal(userId, householdId, cena.id, {})).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(mockedSwap).not.toHaveBeenCalled();
  });

  it('no deja cambiar comidas del plan de otra persona', async () => {
    const cena = await cenaDelLunes();
    const otra = await User.create({ householdId, email: 'x@test.com', passwordHash: 'x', nombre: 'X' });
    await expect(diet.swapMeal(otra.id, householdId, cena.id, {})).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
