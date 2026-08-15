import { ShoppingListItem, Product } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import type { AddShoppingInput, UpdateShoppingInput } from '../validations/shopping.validation.js';

const withProduct = { model: Product, as: 'product', attributes: ['id', 'nombre', 'unidad'] };

export function list(householdId: number) {
  return ShoppingListItem.findAll({
    where: { householdId },
    include: [withProduct],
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
  return ShoppingListItem.create({
    householdId,
    productId: input.productId ?? null,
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

export async function remove(householdId: number, id: number): Promise<void> {
  const item = await findOwned(householdId, id);
  await item.destroy();
}
