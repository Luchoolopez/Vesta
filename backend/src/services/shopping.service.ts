import { sequelize, ShoppingList, ShoppingListItem, Product, Location, PantryItem } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import * as suggestions from './suggestion.service.js';
import type {
  AddShoppingInput,
  CopySuggestionInput,
  CreateListInput,
  PurchaseInput,
  UpdateListInput,
  UpdateShoppingInput,
} from '../validations/shopping.validation.js';

/**
 * Cada ítem muestra "X en stock / min Y", así que hay que traer también el
 * stock del producto. La ubicación se sigue trayendo: la usa la hoja de alta
 * manual, aunque la lista ya no agrupe por ella.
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

const withItems = {
  model: ShoppingListItem,
  as: 'items',
  include: [
    withProduct,
    // Ubicación propia de los ítems cargados a mano.
    { model: Location, as: 'location', attributes: ['id', 'nombre', 'icono'] },
  ],
};

// ===== Listas =====

/** Todas las listas del hogar con sus ítems: es lo que pinta el acordeón. */
export function listLists(householdId: number) {
  return ShoppingList.findAll({
    where: { householdId },
    include: [withItems],
    // Se ordena por id y no por createdAt: el DATETIME no guarda fracciones de
    // segundo, así que varias listas creadas en el mismo segundo empatan y el
    // orden queda a criterio del motor. El id autoincremental es el mismo orden
    // de creación, pero estable.
    order: [
      ['id', 'ASC'],
      // Dentro de cada lista, pendientes primero y lo último agregado arriba.
      [{ model: ShoppingListItem, as: 'items' }, 'comprado', 'ASC'],
      [{ model: ShoppingListItem, as: 'items' }, 'id', 'DESC'],
    ],
  });
}

async function findOwnedList(householdId: number, id: number): Promise<ShoppingList> {
  const list = await ShoppingList.findOne({ where: { id, householdId } });
  if (!list) throw AppError.notFound('Lista no encontrada');
  return list;
}

export function createList(householdId: number, input: CreateListInput) {
  return ShoppingList.create({ householdId, nombre: input.nombre });
}

export async function updateList(householdId: number, id: number, input: UpdateListInput) {
  const list = await findOwnedList(householdId, id);
  return list.update(input);
}

export async function removeList(householdId: number, id: number): Promise<void> {
  const list = await findOwnedList(householdId, id);
  await list.destroy();
}

/** Vacía los ítems ya comprados de una lista. Devuelve cuántos se borraron. */
export async function clearPurchased(householdId: number, listId: number): Promise<number> {
  await findOwnedList(householdId, listId);
  return ShoppingListItem.destroy({ where: { householdId, listId, comprado: true } });
}

// ===== Ítems =====

async function findOwnedItem(householdId: number, id: number): Promise<ShoppingListItem> {
  const item = await ShoppingListItem.findOne({ where: { id, householdId } });
  if (!item) throw AppError.notFound('Ítem de la lista no encontrado');
  return item;
}

/** Alta manual (o desde un producto del catálogo) dentro de una lista. */
export async function addItem(householdId: number, listId: number, input: AddShoppingInput) {
  await findOwnedList(householdId, listId);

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
    listId,
    productId: input.productId ?? null,
    locationId: input.locationId ?? null,
    nombre: nombre as string, // el refine del schema garantiza nombre o productId
    cantidad: input.cantidad,
    comprado: false,
    origen: 'manual',
  });
}

export async function update(householdId: number, id: number, input: UpdateShoppingInput) {
  const item = await findOwnedItem(householdId, id);
  return item.update(input);
}

/**
 * Cierra el ciclo de la compra: marca el ítem como comprado y, si se pide,
 * suma lo comprado al stock de la despensa.
 *
 * Va en una transacción porque marcar el ítem y mover el stock tienen que ir
 * juntos. Ya no hace falta recalcular sugerencias: se calculan al leer, así que
 * el próximo `GET /suggestions` ve el stock nuevo solo.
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
      const pantryItem = await PantryItem.findOne({
        where: { householdId, productId },
        transaction: t,
      });

      if (pantryItem) {
        pantryItem.cantidad = pantryItem.cantidad + cantidadComprada;
        await pantryItem.save({ transaction: t });
      } else {
        // El producto existía en el catálogo pero no en la despensa.
        await PantryItem.create(
          { householdId, productId, cantidad: cantidadComprada, cantidadMinima: 0 },
          { transaction: t },
        );
      }
    }

    return item;
  });
}

export async function remove(householdId: number, id: number): Promise<void> {
  const item = await findOwnedItem(householdId, id);
  await item.destroy();
}

// ===== Sugerencias =====

export function listSuggestions(householdId: number) {
  return suggestions.list(householdId);
}

/**
 * Pasa una sugerencia a una lista real. Recién ahí se convierte en un ítem que
 * se puede tildar; en la tarjeta de sugerencias no se compra nada.
 *
 * Queda con `origen: 'auto'` para distinguir en el historial lo que salió de una
 * sugerencia de lo que el usuario tipeó a mano.
 */
export async function copySuggestion(
  householdId: number,
  listId: number,
  input: CopySuggestionInput,
) {
  await findOwnedList(householdId, listId);

  const product = await Product.findOne({ where: { id: input.productId, householdId } });
  if (!product) throw AppError.badRequest('El producto no existe en tu catálogo');

  const yaEsta = await ShoppingListItem.findOne({
    where: { householdId, productId: product.id, comprado: false },
  });
  if (yaEsta) throw AppError.badRequest('Ese producto ya está pendiente en una lista');

  return ShoppingListItem.create({
    householdId,
    listId,
    productId: product.id,
    locationId: null,
    nombre: product.nombre,
    cantidad: input.cantidad,
    comprado: false,
    origen: 'auto',
  });
}
