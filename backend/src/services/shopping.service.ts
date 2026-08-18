import { sequelize, ShoppingListItem, Product, Location, PantryItem } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import { reconcileAutoSuggestion } from './pantry.service.js';
import type {
  AddShoppingInput,
  PurchaseInput,
  UpdateShoppingInput,
} from '../validations/shopping.validation.js';

/**
 * La lista se agrupa por ubicación y cada ítem muestra "X en stock / min Y",
 * así que hay que traer también la ubicación del producto y su stock.
 */
const withProduct = {
  model: Product,
  as: 'product',
  attributes: ['id', 'nombre', 'unidad'],
  include: [
    { model: Location, as: 'location', attributes: ['id', 'nombre', 'icono'] },
    { model: PantryItem, as: 'pantryItem', attributes: ['id', 'cantidad', 'cantidadMinima'] },
  ],
};

export function list(householdId: number) {
  return ShoppingListItem.findAll({
    where: { householdId },
    include: [
      withProduct,
      // Ubicación propia de los ítems cargados a mano.
      { model: Location, as: 'location', attributes: ['id', 'nombre', 'icono'] },
    ],
    order: [
      ['comprado', 'ASC'], // pendientes primero
      ['createdAt', 'DESC'],
    ],
  });
}

async function findOwned(householdId: number, id: number): Promise<ShoppingListItem> {
  const item = await ShoppingListItem.findOne({ where: { id, householdId } });
  if (!item) throw AppError.notFound('Ítem de la lista no encontrado');
  return item;
}

/** Alta manual (o desde un producto del catálogo). */
export async function addManual(householdId: number, input: AddShoppingInput) {
  let nombre = input.nombre;
  if (input.productId) {
    const product = await Product.findOne({ where: { id: input.productId, householdId } });
    if (!product) throw AppError.badRequest('El producto no existe en tu catálogo');
    nombre = nombre ?? product.nombre;
  }
  if (input.locationId) {
    const location = await Location.findOne({ where: { id: input.locationId, householdId } });
    if (!location) throw AppError.badRequest('La ubicación no existe en tu hogar');
  }

  return ShoppingListItem.create({
    householdId,
    productId: input.productId ?? null,
    locationId: input.locationId ?? null,
    nombre: nombre as string, // el refine del schema garantiza nombre o productId
    cantidad: input.cantidad,
    comprado: false,
    origen: 'manual',
  });
}

export async function update(householdId: number, id: number, input: UpdateShoppingInput) {
  const item = await findOwned(householdId, id);
  return item.update(input);
}

/**
 * Cierra el ciclo de la compra: marca el ítem como comprado y, si se pide,
 * suma lo comprado al stock de la despensa.
 *
 * Va todo en una transacción porque son tres efectos que deben ir juntos:
 * marcar el ítem, actualizar el stock y recalcular la sugerencia automática
 * (si lo comprado no alcanza el mínimo, tiene que volver a sugerirse).
 */
export async function purchase(householdId: number, id: number, input: PurchaseInput) {
  return sequelize.transaction(async (t) => {
    const item = await ShoppingListItem.findOne({ where: { id, householdId }, transaction: t });
    if (!item) throw AppError.notFound('Ítem de la lista no encontrado');

    const cantidadComprada = input.cantidad ?? item.cantidad;

    // Los ítems de texto libre no tienen producto, así que no hay stock que reponer.
    const productId = item.productId;
    const repone = input.reponer && productId !== null;

    item.comprado = true;
    item.cantidad = cantidadComprada;
    item.repuesto = repone;
    await item.save({ transaction: t });

    if (productId !== null && repone) {
      let pantryItem = await PantryItem.findOne({
        where: { householdId, productId },
        transaction: t,
      });

      if (pantryItem) {
        pantryItem.cantidad = pantryItem.cantidad + cantidadComprada;
        await pantryItem.save({ transaction: t });
      } else {
        // El producto existía en el catálogo pero no en la despensa.
        pantryItem = await PantryItem.create(
          { householdId, productId, cantidad: cantidadComprada, cantidadMinima: 0 },
          { transaction: t },
        );
      }

      await reconcileAutoSuggestion(pantryItem, t);
    }

    return item;
  });
}

/** Vacía los ítems ya comprados. Devuelve cuántos se borraron. */
export function clearPurchased(householdId: number): Promise<number> {
  return ShoppingListItem.destroy({ where: { householdId, comprado: true } });
}

export async function remove(householdId: number, id: number): Promise<void> {
  const item = await findOwned(householdId, id);
  await item.destroy();
}
