import { Category } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from '../validations/category.validation.js';

export function list(householdId: number) {
  return Category.findAll({
    where: { householdId },
    order: [
      ['orden', 'ASC'],
      ['nombre', 'ASC'],
    ],
  });
}

export function create(householdId: number, input: CreateCategoryInput) {
  return Category.create({ householdId, nombre: input.nombre, orden: input.orden ?? 0 });
}

async function findOwned(householdId: number, id: number): Promise<Category> {
  const category = await Category.findOne({ where: { id, householdId } });
  if (!category) throw AppError.notFound('Categoría no encontrada');
  return category;
}

export async function update(householdId: number, id: number, input: UpdateCategoryInput) {
  const category = await findOwned(householdId, id);
  return category.update(input);
}

export async function remove(householdId: number, id: number): Promise<void> {
  const category = await findOwned(householdId, id);
  await category.destroy();
}
