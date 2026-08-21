import { asyncHandler } from '../utils/asyncHandler.js';
import * as receiptService from '../services/receipt.service.js';

export const scan = asyncHandler(async (req, res) => {
  const items = await receiptService.scan(req.auth!.householdId, req.body.imagenes);
  res.json({ items });
});

export const confirm = asyncHandler(async (req, res) => {
  const resultado = await receiptService.confirm(req.auth!.householdId, req.body);
  res.json(resultado);
});
