import { Op, UniqueConstraintError, type WhereOptions } from 'sequelize';
import { sequelize, Household, Product, Location } from '../models/index.js';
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

/**
 * Normaliza un nombre para comparar: sin acentos, sin mayúsculas y sin signos.
 * Misma regla que usa la lectura de recibos.
 */
function normalizar(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Crea el producto, o devuelve el que ya existía con ese nombre.
 *
 * En un hogar compartido dos personas cargan "Pan" al mismo tiempo y quedaban
 * dos productos idénticos, cada uno con su stock: la despensa mostraba el mismo
 * ítem repetido y las cuentas dejaban de cerrar. Dentro de un mismo hogar dos
 * productos con el mismo nombre no significan nada distinto, así que se reusa
 * el que ya está.
 *
 * La comparación se hace en una transacción con la fila del hogar bloqueada
 * para que dos altas simultáneas no pasen las dos por el hueco.
 */
export async function create(householdId: number, input: CreateProductInput) {
  if (input.locationId) await assertLocation(householdId, input.locationId);

  const yaExiste = await sequelize.transaction(async (t) => {
    await Household.findByPk(householdId, { transaction: t, lock: t.LOCK.UPDATE });

    const delHogar = await Product.findAll({ where: { householdId }, transaction: t });
    const buscado = normalizar(input.nombre);
    const encontrado = delHogar.find((p) => normalizar(p.nombre) === buscado);
    if (encontrado) return encontrado;

    return Product.create(
      {
        householdId,
        nombre: input.nombre,
        unidad: input.unidad,
        locationId: input.locationId ?? null,
        barcode: input.barcode ?? null,
        imagenUrl: input.imagenUrl ?? null,
      },
      { transaction: t },
    );
  }).catch((err: unknown) => {
    if (err instanceof UniqueConstraintError) {
      throw AppError.badRequest('Ya existe un producto con ese código de barras');
    }
    throw err;
  });

  return yaExiste;
}

/** Alta sin la protección de duplicados (queda por si hace falta forzarla). */
export async function createSinDeduplicar(householdId: number, input: CreateProductInput) {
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
