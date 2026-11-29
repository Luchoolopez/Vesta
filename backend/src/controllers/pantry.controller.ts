import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/pantry.service.js';
import * as actividad from '../services/activity.service.js';
import { listPantryQuerySchema } from '../validations/pantry.validation.js';

export const list = asyncHandler(async (req, res) => {
  const q = listPantryQuerySchema.parse(req.query);
  res.json(await service.list(req.auth!.householdId, q));
});

export const addMany = asyncHandler(async (req, res) => {
  res.status(201).json(await service.addMany(req.auth!.householdId, req.body));
});

export const getById = asyncHandler(async (req, res) => {
  res.json(await service.getById(req.auth!.householdId, Number(req.params.id)));
});

export const add = asyncHandler(async (req, res) => {
  res.status(201).json(await service.add(req.auth!.householdId, req.body));
});

export const update = asyncHandler(async (req, res) => {
  const antes = await service.getById(req.auth!.householdId, Number(req.params.id));
  const cantidadPrevia = antes.cantidad;

  const item = await service.update(req.auth!.householdId, Number(req.params.id), req.body);

  // Solo se anota si de verdad cambió el stock: editar el vencimiento no es
  // un movimiento de despensa.
  const delta = item.cantidad - cantidadPrevia;
  if (delta !== 0) {
    await actividad.registrar({
      householdId: req.auth!.householdId,
      userId: req.auth!.userId,
      accion: delta > 0 ? 'stock_repuesto' : 'stock_consumido',
      objeto: antes.product?.nombre ?? 'Producto',
      cantidad: Math.abs(delta),
    });
  }

  res.json(item);
});

export const adjust = asyncHandler(async (req, res) => {
  res.json(await service.adjust(req.auth!.householdId, Number(req.params.id), req.body.delta));
});

export const remove = asyncHandler(async (req, res) => {
  await service.remove(req.auth!.householdId, Number(req.params.id));
  res.status(204).send();
});
