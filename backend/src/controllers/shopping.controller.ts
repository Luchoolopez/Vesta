import { asyncHandler } from '../utils/asyncHandler.js';
import * as service from '../services/shopping.service.js';

// ===== Listas =====

export const listLists = asyncHandler(async (req, res) => {
  res.json(await service.listLists(req.auth!.householdId));
});

export const createList = asyncHandler(async (req, res) => {
  res.status(201).json(await service.createList(req.auth!.householdId, req.body));
});

export const updateList = asyncHandler(async (req, res) => {
  res.json(await service.updateList(req.auth!.householdId, Number(req.params.id), req.body));
});

export const removeList = asyncHandler(async (req, res) => {
  await service.removeList(req.auth!.householdId, Number(req.params.id));
  res.status(204).send();
});

export const clearPurchased = asyncHandler(async (req, res) => {
  const eliminados = await service.clearPurchased(req.auth!.householdId, Number(req.params.id));
  res.json({ eliminados });
});

// ===== Ítems =====

export const addItem = asyncHandler(async (req, res) => {
  const item = await service.addItem(req.auth!.householdId, Number(req.params.id), req.body);
  res.status(201).json(item);
});

export const update = asyncHandler(async (req, res) => {
  res.json(await service.update(req.auth!.householdId, Number(req.params.id), req.body));
});

export const purchase = asyncHandler(async (req, res) => {
  res.json(await service.purchase(req.auth!.householdId, Number(req.params.id), req.body));
});

export const remove = asyncHandler(async (req, res) => {
  await service.remove(req.auth!.householdId, Number(req.params.id));
  res.status(204).send();
});

// ===== Sugerencias =====

export const listSuggestions = asyncHandler(async (req, res) => {
  res.json(await service.listSuggestions(req.auth!.householdId));
});

export const copySuggestion = asyncHandler(async (req, res) => {
  const item = await service.copySuggestion(req.auth!.householdId, Number(req.params.id), req.body);
  res.status(201).json(item);
});
