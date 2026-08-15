import { PantryItem, Product, Recipe } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import * as ai from './ai.service.js';

const MAX_INGREDIENTES = 40;

/** Genera recetas con IA a partir del stock disponible y las guarda. */
export async function suggest(householdId: number) {
  const items = await PantryItem.findAll({
    where: { householdId },
    include: [{ model: Product, as: 'product', attributes: ['nombre'] }],
  });

  const ingredientes = items
    .filter((i) => i.cantidad > 0 && i.product?.nombre)
    .map((i) => i.product!.nombre)
    .slice(0, MAX_INGREDIENTES);

  if (ingredientes.length < 2) {
    throw AppError.badRequest('Cargá al menos 2 productos con stock para pedir recetas');
  }

  const recetas = await ai.generateRecipes(ingredientes);

  return Recipe.bulkCreate(
    recetas.map((r) => ({
      householdId,
      titulo: r.titulo,
      ingredientes: r.ingredientes,
      pasos: r.pasos,
      generadaPorIa: true,
    })),
  );
}

/** Recetas guardadas del hogar. */
export function listSaved(householdId: number) {
  return Recipe.findAll({
    where: { householdId },
    order: [['createdAt', 'DESC']],
    limit: 50,
  });
}
