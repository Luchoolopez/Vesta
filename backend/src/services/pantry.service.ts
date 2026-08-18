import { Op, literal, type WhereOptions, type Transaction } from 'sequelize';
import {
  sequelize,
  PantryItem,
  Product,
  Location,
  ShoppingListItem,
  ConsumptionLog,
} from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import { parsePagination, buildPage } from '../utils/pagination.js';
import type {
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

/**
 * Regla de negocio central: mantiene sincronizada la sugerencia automática de
 * la lista de compras según el stock vs el mínimo.
 * - Si el stock quedó **por debajo** del mínimo y no hay ya una sugerencia
 *   `auto` pendiente → la crea.
 * - Si el stock llegó al mínimo y había una sugerencia `auto` pendiente → la elimina.
 * Los ítems `manual` NUNCA se tocan.
 *
 * La comparación es estricta (`<`, no `<=`) a propósito: `cantidadMinima` es el
 * piso que se quiere mantener, así que estar justo en el mínimo ya está bien.
 * Con `<=`, un producto parado en su mínimo quedaba sugerido para siempre y
 * volvía a la lista apenas se terminaba de comprar.
 */
export async function reconcileAutoSuggestion(item: PantryItem, t?: Transaction): Promise<void> {
  const below = item.cantidad < item.cantidadMinima;
  const existingAuto = await ShoppingListItem.findOne({
    where: {
      householdId: item.householdId,
      productId: item.productId,
      origen: 'auto',
      comprado: false,
    },
    transaction: t,
  });

  if (below && !existingAuto) {
    const product = item.product ?? (await Product.findByPk(item.productId, { transaction: t }));
    await ShoppingListItem.create(
      {
        householdId: item.householdId,
        productId: item.productId,
        nombre: product?.nombre ?? 'Producto',
        // Cuánto comprar para volver al mínimo (al menos 1).
        cantidad: Math.max(1, Math.ceil(item.cantidadMinima - item.cantidad)),
        comprado: false,
        origen: 'auto',
      },
      { transaction: t },
    );
  } else if (!below && existingAuto) {
    await existingAuto.destroy({ transaction: t });
  }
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
  return sequelize.transaction(async (t) => {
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
    item.product = product;
    await reconcileAutoSuggestion(item, t);
    return item;
  });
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

    await reconcileAutoSuggestion(item, t);
    return item;
  });
}

/**
 * Ajuste incremental de cantidad (+1 al reponer, -1 al consumir).
 * Nunca baja de 0. Registra el consumo real en ConsumptionLog y reconcilia la
 * sugerencia automática. Todo atómico.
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

    await reconcileAutoSuggestion(item, t);
    return item;
  });
}

export async function remove(householdId: number, id: number): Promise<void> {
  const item = await findOwned(householdId, id);
  await item.destroy();
}
