import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/product.service.js';
import { listProductsQuerySchema } from '../validations/product.validation.js';
import * as actividad from '../services/activity.service.js';

export const list = asyncHandler(async (req, res) => {
  const q = listProductsQuerySchema.parse(req.query);
  res.json(await service.list(req.auth!.householdId, q));
});

export const getById = asyncHandler(async (req, res) => {
  res.json(await service.getById(req.auth!.householdId, Number(req.params.id)));
});

export const create = asyncHandler(async (req, res) => {
  const producto = await service.create(req.auth!.householdId, req.body);
  await actividad.registrar({
    householdId: req.auth!.householdId,
    userId: req.auth!.userId,
    accion: 'producto_creado',
    objeto: producto.nombre,
  });
  res.status(201).json(producto);
});

export const update = asyncHandler(async (req, res) => {
  const producto = await service.update(req.auth!.householdId, Number(req.params.id), req.body);
  await actividad.registrar({
    householdId: req.auth!.householdId,
    userId: req.auth!.userId,
    accion: 'producto_editado',
    objeto: producto.nombre,
  });
  res.json(producto);
});

export const remove = asyncHandler(async (req, res) => {
  // Se lee antes de borrar: después ya no está el nombre para el historial.
  const producto = await service.getById(req.auth!.householdId, Number(req.params.id));
  await service.remove(req.auth!.householdId, Number(req.params.id));
  await actividad.registrar({
    householdId: req.auth!.householdId,
    userId: req.auth!.userId,
    accion: 'producto_borrado',
    objeto: producto.nombre,
  });
  res.status(204).send();
});
