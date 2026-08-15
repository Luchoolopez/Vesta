import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/location.service.js';

export const list = asyncHandler(async (req, res) => {
  res.json(await service.list(req.auth!.householdId));
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await service.create(req.auth!.householdId, req.body));
});

export const update = asyncHandler(async (req, res) => {
  res.json(await service.update(req.auth!.householdId, Number(req.params.id), req.body));
});

export const remove = asyncHandler(async (req, res) => {
  await service.remove(req.auth!.householdId, Number(req.params.id));
  res.status(204).send();
});
