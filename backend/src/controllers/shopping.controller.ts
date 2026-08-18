import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/shopping.service.js';

export const list = asyncHandler(async (req, res) => {
  res.json(await service.list(req.auth!.householdId));
});

export const add = asyncHandler(async (req, res) => {
  res.status(201).json(await service.addManual(req.auth!.householdId, req.body));
});

export const update = asyncHandler(async (req, res) => {
  res.json(await service.update(req.auth!.householdId, Number(req.params.id), req.body));
});

export const purchase = asyncHandler(async (req, res) => {
  res.json(await service.purchase(req.auth!.householdId, Number(req.params.id), req.body));
});

export const clearPurchased = asyncHandler(async (req, res) => {
  const eliminados = await service.clearPurchased(req.auth!.householdId);
  res.json({ eliminados });
});

export const remove = asyncHandler(async (req, res) => {
  await service.remove(req.auth!.householdId, Number(req.params.id));
  res.status(204).send();
});
