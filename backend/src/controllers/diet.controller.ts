import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/diet.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.json(await service.getProfile(req.auth!.userId));
});

export const saveProfile = asyncHandler(async (req, res) => {
  res.json(await service.saveProfile(req.auth!.userId, req.body));
});

export const getPlan = asyncHandler(async (req, res) => {
  res.json(await service.getPlan(req.auth!.userId, req.auth!.householdId));
});

export const generatePlan = asyncHandler(async (req, res) => {
  res.json(await service.generatePlan(req.auth!.userId, req.auth!.householdId));
});

export const getShopping = asyncHandler(async (req, res) => {
  res.json(await service.getShopping(req.auth!.userId, req.auth!.householdId));
});

export const addShopping = asyncHandler(async (req, res) => {
  res.status(201).json(await service.addShopping(req.auth!.householdId, req.body));
});

export const getMeal = asyncHandler(async (req, res) => {
  res.json(await service.getMeal(req.auth!.userId, req.auth!.householdId, Number(req.params.id)));
});

export const generateMealSteps = asyncHandler(async (req, res) => {
  res.json(
    await service.generateMealSteps(req.auth!.userId, req.auth!.householdId, Number(req.params.id)),
  );
});

export const updateMeal = asyncHandler(async (req, res) => {
  res.json(
    await service.updateMeal(
      req.auth!.userId,
      req.auth!.householdId,
      Number(req.params.id),
      req.body,
    ),
  );
});
