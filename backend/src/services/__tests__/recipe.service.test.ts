import { beforeEach, afterAll, describe, it, expect, vi } from 'vitest';

// Mock del cliente de IA: los tests NUNCA pegan a Gemini real.
vi.mock('../ai.service.js', () => ({
  generateRecipes: vi.fn(),
}));

import { sequelize, Household, Product, PantryItem, Recipe } from '../../models/index.js';
import * as ai from '../ai.service.js';
import * as recipeService from '../recipe.service.js';

const mockedGenerate = vi.mocked(ai.generateRecipes);

let householdId: number;

async function addStock(nombre: string, cantidad: number) {
  const p = await Product.create({ householdId, nombre, unidad: 'unidad' });
  await PantryItem.create({ householdId, productId: p.id, cantidad, cantidadMinima: 0 });
}

beforeEach(async () => {
  await sequelize.sync({ force: true });
  const h = await Household.create({ nombre: 'Casa test' });
  householdId = h.id;
  mockedGenerate.mockReset();
});

afterAll(async () => {
  await sequelize.close();
});

describe('recipe.service.suggest', () => {
  it('con menos de 2 ingredientes NO llama a la IA y falla con 400', async () => {
    await addStock('Sal', 1);
    await expect(recipeService.suggest(householdId)).rejects.toMatchObject({ statusCode: 400 });
    expect(mockedGenerate).not.toHaveBeenCalled();
  });

  it('arma el contexto con el stock disponible y guarda las recetas', async () => {
    await addStock('Fideos', 2);
    await addStock('Tomate', 3);
    await addStock('Ajo', 0); // sin stock → no debe ir a la IA

    mockedGenerate.mockResolvedValue([
      {
        titulo: 'Fideos con tomate',
        ingredientes: ['Fideos', 'Tomate'],
        pasos: ['Hervir', 'Mezclar'],
        tiempoMinutos: 20,
        dificultad: 'Fácil',
        porciones: 2,
      },
    ]);

    const result = await recipeService.suggest(householdId);

    // Llamó a la IA solo con los productos con stock
    expect(mockedGenerate).toHaveBeenCalledOnce();
    const ingredientesEnviados = mockedGenerate.mock.calls[0][0];
    expect(ingredientesEnviados).toContain('Fideos');
    expect(ingredientesEnviados).toContain('Tomate');
    expect(ingredientesEnviados).not.toContain('Ajo');

    // Guardó la receta devuelta
    expect(result).toHaveLength(1);
    expect(await Recipe.count({ where: { householdId } })).toBe(1);
    const saved = await Recipe.findOne({ where: { householdId } });
    expect(saved?.titulo).toBe('Fideos con tomate');
    expect(saved?.generadaPorIa).toBe(true);
  });

  it('cuenta cuántos ingredientes de la receta hay en la despensa', async () => {
    await addStock('Fideos', 2);
    await addStock('Tomate triturado', 3);

    mockedGenerate.mockResolvedValue([
      {
        titulo: 'Fideos con tomate',
        // "Tomate" matchea con "Tomate triturado"; "Albahaca" no está.
        ingredientes: ['Fideos', 'Tomate', 'Albahaca'],
        pasos: ['Hervir'],
        tiempoMinutos: 15,
        dificultad: 'Fácil',
        porciones: 2,
      },
    ]);

    const [receta] = await recipeService.suggest(householdId);
    expect(receta.ingredientesDisponibles).toBe(2);

    // El detalle marca cuál falta, que es lo que muestra la pantalla de receta.
    expect(receta.ingredientesDetalle).toEqual([
      { nombre: 'Fideos', disponible: true },
      { nombre: 'Tomate', disponible: true },
      { nombre: 'Albahaca', disponible: false },
    ]);
  });

  it('guarda el tiempo y la dificultad que estima la IA', async () => {
    await addStock('Fideos', 2);
    await addStock('Tomate', 3);
    mockedGenerate.mockResolvedValue([
      {
        titulo: 'Tarta',
        ingredientes: ['Fideos'],
        pasos: ['Hornear'],
        tiempoMinutos: 45,
        dificultad: 'Media',
        porciones: 2,
      },
    ]);

    await recipeService.suggest(householdId);

    const guardada = await Recipe.findOne({ where: { householdId } });
    expect(guardada?.tiempoMinutos).toBe(45);
    expect(guardada?.dificultad).toBe('Media');
  });

  it('propaga el error de la IA (no guarda nada)', async () => {
    await addStock('Fideos', 2);
    await addStock('Tomate', 3);
    mockedGenerate.mockRejectedValue(Object.assign(new Error('IA caída'), { statusCode: 503 }));

    await expect(recipeService.suggest(householdId)).rejects.toBeTruthy();
    expect(await Recipe.count({ where: { householdId } })).toBe(0);
  });
});
