import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/activity.service.js';

export const list = asyncHandler(async (req, res) => {
  res.json(
    await service.list(req.auth!.householdId, {
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    }),
  );
});
