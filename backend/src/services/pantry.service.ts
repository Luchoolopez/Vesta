import { Op, literal, type WhereOptions, type Transaction } from 'sequelize';
import { sequelize, PantryItem, Product, Location, ConsumptionLog } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import { parsePagination, buildPage } from '../utils/pagination.js';
import * as receipts from './receipt.service.js';
import type {
  BulkPantryInput,
  AddPantryInput,
  UpdatePantryInput,
  ListPantryQuery,
} from '../validations/pantry.validation.js';

async function findOwned(householdId: number, id: number, t?: Transaction): Promise<PantryItem> {
  const item = await PantryItem.findOne({
    where: { id, householdId },
    include: [{ model: Product, as: 'product' }],
    transaction: t,
  });
  if (!item) throw AppError.notFound('Ítem de despensa no encontrado');
  return item;
}

export async function list(householdId: number, q: ListPantryQuery) {
  const { page, limit, offset } = parsePagination({ page: q.page, limit: q.limit });

  // belowMin compara dos columnas → literal SQL.
  const where: WhereOptions =
    q.belowMin === 'true'
      ? { householdId, [Op.and]: [literal('cantidad <= cantidad_minima')] }
      : { householdId };

  const productWhere: Record<string, unknown> = {};
  if (q.search) productWhere.nombre = { [Op.like]: `%${q.search}%` };
  if (q.locationId) productWhere.locationId = q.locationId;
  const hasProductFilter = Object.keys(productWhere).length > 0;

  const { rows, count } = await PantryItem.findAndCountAll({
    where,
    include: [
      {
        model: Product,
        as: 'product',
        required: true,
        where: hasProductFilter ? (productWhere as WhereOptions) : undefined,
        include: [{ model: Location, as: 'location', attributes: ['id', 'nombre', 'icono'] }],
      },
    ],
    order: [['updatedAt', 'DESC']],
    limit,
    offset,
    distinct: true,
  });

  return buildPage(rows, count, page, limit);
}

/** Un ítem puntual, con su producto y ubicación (para la pantalla de edición). */
export async function getById(householdId: number, id: number) {
  const item = await PantryItem.findOne({
    where: { id, householdId },
    include: [
      {
        model: Product,
        as: 'product',
        include: [{ model: Location, as: 'location', attributes: ['id', 'nombre', 'icono'] }],
      },
    ],
  });
  if (!item) throw AppError.notFound('Ítem de despensa no encontrado');
  return item;
}

export async function add(householdId: number, input: AddPantryInput) {
  const creado = await sequelize.transaction(async (t) => {
    const product = await Product.findOne({
      where: { id: input.productId, householdId },
      transaction: t,
    });
    if (!product) throw AppError.badRequest('El producto no existe en tu catálogo');

    const existing = await PantryItem.findOne({
      where: { householdId, productId: input.productId },
      transaction: t,
    });
    if (existing) {
      throw AppError.badRequest('Ese producto ya está en la despensa; ajustá su cantidad');
    }

    const item = await PantryItem.create(
      {
        householdId,
        productId: input.productId,
        cantidad: input.cantidad,
        cantidadMinima: input.cantidadMinima,
        fechaVencimiento: input.fechaVencimiento ?? null,
      },
      { transaction: t },
    );
    return item;
  });

  // Se relee fuera de la transacción (adentro sería otra conexión y no vería el
  // insert sin commitear). Antes acá se hacía `item.product = product`, pero
  // Sequelize serializa solo `dataValues`, así que el producto no llegaba al
  // JSON; releyendo, además, el ítem sale con la misma forma que en el listado.
  return getById(householdId, creado.id);
}

export async function update(householdId: number, id: number, input: UpdatePantryInput) {
  return sequelize.transaction(async (t) => {
    const item = await findOwned(householdId, id, t);
    const before = item.cantidad;

    await item.update(input, { transaction: t });

    // Bajar la cantidad desde la edición también es consumo: si no se registra
    // acá, el historial (y la predicción que se apoya en él) queda incompleto.
    const consumed = before - item.cantidad;
    if (consumed > 0) {
      await ConsumptionLog.create(
        { householdId, productId: item.productId, cantidad: consumed },
        { transaction: t },
      );
    }

    return item;
  });
}

/**
 * Ajuste incremental de cantidad (+1 al reponer, -1 al consumir).
 * Nunca baja de 0. Registra el consumo real en ConsumptionLog. Todo atómico.
 */
export async function adjust(householdId: number, id: number, delta: number) {
  return sequelize.transaction(async (t) => {
    const item = await findOwned(householdId, id, t);
    const before = item.cantidad;
    item.cantidad = Math.max(0, before + delta);
    await item.save({ transaction: t });

    const consumed = before - item.cantidad;
    if (consumed > 0) {
      await ConsumptionLog.create(
        { householdId, productId: item.productId, cantidad: consumed },
        { transaction: t },
      );
    }

    return item;
  });
}

export async function remove(householdId: number, id: number): Promise<void> {
  const item = await findOwned(householdId, id);
  await item.destroy();
}

/**
 * Alta de varios productos de una vez, cada uno en la ubicación de su tipo.
 *
 * Reutiliza la confirmación de recibos, que ya resuelve en una transacción
 * "crear el producto si no existe y sumar stock". Lo que se agrega acá es
 * pasar de tipo de ubicación (`fridge`) al id de esa ubicación en el hogar, y
 * reconocer productos que ya estaban en el catálogo para no duplicarlos.
 */
export async function addMany(householdId: number, input: BulkPantryInput) {
  const [ubicaciones, productos] = await Promise.all([
    Location.findAll({ where: { householdId }, attributes: ['id', 'icono'] }),
    Product.findAll({ where: { householdId }, attributes: ['id', 'nombre'] }),
  ]);
  const porIcono = new Map(ubicaciones.map((u) => [u.icono, u.id]));
  const porNombre = new Map(productos.map((p) => [p.nombre.trim().toLowerCase(), p]));

  return receipts.confirm(householdId, {
    items: input.items.map((item) => {
      const existente = porNombre.get(item.nombre.trim().toLowerCase());
      return {
        // Con el nombre del catálogo: la confirmación renombra el producto si
        // el nombre que llega es distinto, y "leche" pisaba a "Leche".
        nombre: existente?.nombre ?? item.nombre,
        cantidad: item.cantidad,
        unidad: item.unidad,
        productId: existente?.id ?? null,
        locationId: item.ubicacion ? (porIcono.get(item.ubicacion) ?? null) : null,
      };
    }),
  });
}
