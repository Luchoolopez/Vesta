import { Op, UniqueConstraintError, type WhereOptions } from 'sequelize';
import { Product, Location } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import { parsePagination, buildPage } from '../utils/pagination.js';
import type {
  CreateProductInput,
  UpdateProductInput,
  ListProductsQuery,
} from '../validations/product.validation.js';

const withLocation = { model: Location, as: 'location', attributes: ['id', 'nombre', 'icono'] };

async function assertLocation(householdId: number, locationId: number): Promise<void> {
  const location = await Location.findOne({ where: { id: locationId, householdId } });
  if (!location) throw AppError.badRequest('La ubicación no existe en tu hogar');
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
  if (q.locationId) where.locationId = q.locationId;

  const { rows, count } = await Product.findAndCountAll({
    where: where as WhereOptions,
    include: [withLocation],
    order: [['nombre', 'ASC']],
    limit,
    offset,
  });

  return buildPage(rows, count, page, limit);
}

export async function getById(householdId: number, id: number) {
  const product = await Product.findOne({
    where: { id, householdId },
    include: [withLocation],
  });
  if (!product) throw AppError.notFound('Producto no encontrado');
  return product;
}

export async function create(householdId: number, input: CreateProductInput) {
  if (input.locationId) await assertLocation(householdId, input.locationId);
  try {
    return await Product.create({
      householdId,
      nombre: input.nombre,
      unidad: input.unidad,
      locationId: input.locationId ?? null,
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
  if (input.locationId) await assertLocation(householdId, input.locationId);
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
