import { Op, UniqueConstraintError, type WhereOptions } from 'sequelize';
import { Product, Category } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import { parsePagination, buildPage } from '../utils/pagination.js';
import type {
  CreateProductInput,
  UpdateProductInput,
  ListProductsQuery,
} from '../validations/product.validation.js';

const withCategory = { model: Category, as: 'category', attributes: ['id', 'nombre'] };

async function assertCategory(householdId: number, categoryId: number): Promise<void> {
  const category = await Category.findOne({ where: { id: categoryId, householdId } });
  if (!category) throw AppError.badRequest('La categoría no existe en tu hogar');
}

async function findOwned(householdId: number, id: number): Promise<Product> {
  const product = await Product.findOne({ where: { id, householdId } });
  if (!product) throw AppError.notFound('Producto no encontrado');
  return product;
}

export async function list(householdId: number, q: ListProductsQuery) {
  const { page, limit, offset } = parsePagination({ page: q.page, limit: q.limit });

  const where: Record<string, unknown> = { householdId };
  if (q.search) where.nombre = { [Op.like]: `%${q.search}%` };
  if (q.categoryId) where.categoryId = q.categoryId;

  const { rows, count } = await Product.findAndCountAll({
    where: where as WhereOptions,
    include: [withCategory],
    order: [['nombre', 'ASC']],
    limit,
    offset,
  });

  return buildPage(rows, count, page, limit);
}

export async function getById(householdId: number, id: number) {
  const product = await Product.findOne({
    where: { id, householdId },
    include: [withCategory],
  });
  if (!product) throw AppError.notFound('Producto no encontrado');
  return product;
}

export async function create(householdId: number, input: CreateProductInput) {
  if (input.categoryId) await assertCategory(householdId, input.categoryId);
  try {
    return await Product.create({
      householdId,
      nombre: input.nombre,
      unidad: input.unidad,
      categoryId: input.categoryId ?? null,
      barcode: input.barcode ?? null,
      imagenUrl: input.imagenUrl ?? null,
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw AppError.badRequest('Ya existe un producto con ese código de barras');
    }
    throw err;
  }
}

export async function update(householdId: number, id: number, input: UpdateProductInput) {
  const product = await findOwned(householdId, id);
  if (input.categoryId) await assertCategory(householdId, input.categoryId);
  try {
    return await product.update(input);
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw AppError.badRequest('Ya existe un producto con ese código de barras');
    }
    throw err;
  }
}

export async function remove(householdId: number, id: number): Promise<void> {
  const product = await findOwned(householdId, id);
  await product.destroy();
}
