import { asyncHandler } from '../utils/asyncHandler.js';
import * as householdService from '../services/household.service.js';

export const getMine = asyncHandler(async (req, res) => {
  const household = await householdService.getWithMembers(req.auth!.householdId);
  res.json(household);
});
