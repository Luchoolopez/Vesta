import { PantryItem, Product, Recipe } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import * as ai from './ai.service.js';

const MAX_INGREDIENTES = 40;

/** Nombres de los productos con stock, tal cual los cargó el usuario. */
async function pantryNames(householdId: number): Promise<string[]> {
  const items = await PantryItem.findAll({
    where: { householdId },
    include: [{ model: Product, as: 'product', attributes: ['nombre'] }],
  });

  return items
    .filter((i) => i.cantidad > 0 && i.product?.nombre)
    .map((i) => i.product!.nombre);
}

/**
 * Cuántos ingredientes de la receta hay hoy en la despensa.
 *
 * Se compara por coincidencia parcial en ambos sentidos porque los nombres rara
 * vez calzan exactos: la receta dice "tomate" y la despensa "Tomate triturado".
 * Se calcula al momento de listar (no se guarda) para que no quede viejo cuando
 * cambia el stock.
 */
function contarDisponibles(ingredientes: string[], despensa: string[]): number {
  const enDespensa = despensa.map((p) => p.toLowerCase());
  return ingredientes.filter((ing) => {
    const i = ing.toLowerCase();
    return enDespensa.some((p) => i.includes(p) || p.includes(i));
  }).length;
}

/**
 * Agrega el contador a cada receta, sin tocar lo guardado.
 *
 * Devuelve objetos planos y no instancias: Sequelize serializa únicamente sus
 * `dataValues`, así que un campo calculado puesto sobre la instancia no llegaría
 * al JSON de la respuesta.
 */
function conDisponibilidad(recetas: Recipe[], despensa: string[]) {
  return recetas.map((receta) => ({
    ...receta.toJSON(),
    ingredientesDisponibles: contarDisponibles(receta.ingredientes, despensa),
  }));
}

/** Genera recetas con IA a partir del stock disponible y las guarda. */
export async function suggest(householdId: number) {
  const despensa = await pantryNames(householdId);
  const ingredientes = despensa.slice(0, MAX_INGREDIENTES);

  if (ingredientes.length < 2) {
    throw AppError.badRequest('Cargá al menos 2 productos con stock para pedir recetas');
  }

  const recetas = await ai.generateRecipes(ingredientes);

  const guardadas = await Recipe.bulkCreate(
    recetas.map((r) => ({
      householdId,
      titulo: r.titulo,
      ingredientes: r.ingredientes,
      pasos: r.pasos,
      tiempoMinutos: r.tiempoMinutos,
      dificultad: r.dificultad,
      generadaPorIa: true,
    })),
  );

  return conDisponibilidad(guardadas, despensa);
}

/** Recetas guardadas del hogar. */
export async function listSaved(householdId: number) {
  const [recetas, despensa] = await Promise.all([
    Recipe.findAll({ where: { householdId }, order: [['createdAt', 'DESC']], limit: 50 }),
    pantryNames(householdId),
  ]);

  return conDisponibilidad(recetas, despensa);
}
