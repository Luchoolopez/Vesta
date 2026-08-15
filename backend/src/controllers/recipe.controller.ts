import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/recipe.service.js';

export const suggest = asyncHandler(async (req, res) => {
  res.json(await service.suggest(req.auth!.householdId));
});

export const list = asyncHandler(async (req, res) => {
  res.json(await service.listSaved(req.auth!.householdId));
});
