import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/alert.service.js';

export const list = asyncHandler(async (req, res) => {
  res.json(await service.list(req.auth!.householdId));
});
