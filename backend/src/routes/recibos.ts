import { Router } from 'express';
import * as receiptController from '../controllers/receipt.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import { aiSuggestLimiter } from '../config/rateLimit.js';
import {
  scanReceiptSchema,
  confirmReceiptSchema,
} from '../validations/receipt.validation.js';

const router = Router();

// Leer el recibo pega contra Gemini: va con el limiter dedicado de IA.
router.post(
  '/scan',
  authenticate,
  aiSuggestLimiter,
  validate(scanReceiptSchema),
  receiptController.scan,
);

// Confirmar no usa IA (ya está revisado por la persona), así que no se limita.
router.post('/confirm', authenticate, validate(confirmReceiptSchema), receiptController.confirm);

export default router;
