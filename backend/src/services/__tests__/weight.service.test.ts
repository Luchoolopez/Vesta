import { beforeEach, afterAll, describe, it, expect, vi } from 'vitest';

vi.mock('../ai.service.js', () => ({
  generateRecipes: vi.fn(),
  generateMealPlan: vi.fn(),
  generateMealSteps: vi.fn(),
}));

import { sequelize, Household, User, NutritionProfile, WeightLog } from '../../models/index.js';
import * as diet from '../diet.service.js';
import * as peso from '../weight.service.js';
import { fechaEn, hoy } from '../../utils/fecha.handle.js';
import type { NutritionProfileInput } from '../../validations/diet.validation.js';

let householdId: number;
let userId: number;

const perfil: NutritionProfileInput = {
  sexo: 'masculino',
  edad: 35,
  alturaCm: 180,
  pesoKg: 90,
  actividad: 'moderada',
  objetivo: 'bajar',
  comidasPorDia: 3,
};

beforeEach(async () => {
  await sequelize.sync({ force: true });
  householdId = (await Household.create({ nombre: 'Casa' })).id;
  userId = (
    await User.create({ householdId, email: 'peso@test.com', passwordHash: 'x', nombre: 'Test' })
  ).id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('registro desde el cuestionario', () => {
  it('el peso del perfil es el primer punto del gráfico', async () => {
    await diet.saveProfile(userId, perfil);
    const r = await peso.resumen(userId);
    expect(r.registros).toHaveLength(1);
    expect(r.actual?.pesoKg).toBe(90);
  });

  it('editar otras preferencias con el mismo peso no agrega registros', async () => {
    await diet.saveProfile(userId, perfil);
    await diet.saveProfile(userId, { ...perfil, comidasPorDia: 4 });
    expect(await WeightLog.count({ where: { userId } })).toBe(1);
  });
});

describe('registrar', () => {
  beforeEach(async () => {
    await diet.saveProfile(userId, perfil);
  });

  it('actualiza el peso del perfil y recalcula las calorías', async () => {
    const antes = (await NutritionProfile.findOne({ where: { userId } }))!.caloriasObjetivo;
    // El inicial, una semana antes (si no, el de hoy lo reemplazaría).
    await WeightLog.update({ fecha: fechaEn(-7) }, { where: { userId } });
    const r = await peso.registrar(userId, { pesoKg: 80 });

    const despues = await NutritionProfile.findOne({ where: { userId } });
    expect(despues?.pesoKg).toBe(80);
    expect(despues!.caloriasObjetivo).toBeLessThan(antes);
    expect(r.objetivoCambio).toEqual({ anterior: antes, nuevo: despues!.caloriasObjetivo });
    expect(r.cambioKg).toBe(-10);
  });

  it('pesarse dos veces el mismo día reemplaza el valor', async () => {
    await peso.registrar(userId, { pesoKg: 89.4 });
    await peso.registrar(userId, { pesoKg: 89.2 });
    const r = await peso.resumen(userId);
    expect(r.registros).toHaveLength(1);
    expect(r.actual?.pesoKg).toBe(89.2);
  });

  it('un registro de un día anterior no pisa el peso actual del perfil', async () => {
    await peso.registrar(userId, { pesoKg: 95, fecha: fechaEn(-10) });
    expect((await NutritionProfile.findOne({ where: { userId } }))?.pesoKg).toBe(90);
  });

  it('no acepta fechas a futuro', async () => {
    await expect(peso.registrar(userId, { pesoKg: 88, fecha: fechaEn(1) })).rejects.toMatchObject({
      statusCode: 400,
    });
  });
});

describe('borrar', () => {
  it('al borrar el último, el perfil vuelve al peso anterior', async () => {
    await diet.saveProfile(userId, perfil);
    await peso.registrar(userId, { pesoKg: 90, fecha: fechaEn(-7) });
    const hoyRegistro = await WeightLog.findOne({ where: { userId, fecha: hoy() } });
    await peso.registrar(userId, { pesoKg: 87 });

    await peso.borrar(userId, hoyRegistro!.id);
    expect((await NutritionProfile.findOne({ where: { userId } }))?.pesoKg).toBe(90);
  });

  it('no deja borrar registros de otra persona', async () => {
    await diet.saveProfile(userId, perfil);
    const registro = await WeightLog.findOne({ where: { userId } });
    const otra = await User.create({ householdId, email: 'otra@test.com', passwordHash: 'x', nombre: 'Otra' });
    await expect(peso.borrar(otra.id, registro!.id)).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('tendencia y avisos', () => {
  it('calcula kilos por semana con una regresión', () => {
    const t = peso.tendenciaSemanal([
      { fecha: '2026-11-01', pesoKg: 90 },
      { fecha: '2026-11-08', pesoKg: 89.5 },
      { fecha: '2026-11-15', pesoKg: 89 },
    ]);
    expect(t).toBe(-0.5);
  });

  it('sin una semana de datos no inventa un ritmo', () => {
    expect(
      peso.tendenciaSemanal([
        { fecha: '2026-11-01', pesoKg: 90 },
        { fecha: '2026-11-03', pesoKg: 89 },
      ]),
    ).toBeNull();
  });

  it('avisa si se baja más de 1 kg por semana', async () => {
    await diet.saveProfile(userId, { ...perfil, pesoKg: 95 });
    await peso.registrar(userId, { pesoKg: 95, fecha: fechaEn(-14) });
    await peso.registrar(userId, { pesoKg: 93, fecha: fechaEn(-7) });
    await peso.registrar(userId, { pesoKg: 91 });

    const r = await peso.resumen(userId);
    expect(r.tendenciaSemanal).toBeLessThan(-1);
    expect(r.aviso).toMatch(/más de 1 kg por semana/);
  });

  it('a un ritmo gradual no hay aviso', async () => {
    await diet.saveProfile(userId, perfil);
    await peso.registrar(userId, { pesoKg: 90, fecha: fechaEn(-14) });
    await peso.registrar(userId, { pesoKg: 89.5, fecha: fechaEn(-7) });
    await peso.registrar(userId, { pesoKg: 89 });

    const r = await peso.resumen(userId);
    expect(r.aviso).toBeNull();
    expect(r.diasDesdeUltimo).toBe(0);
  });
});
