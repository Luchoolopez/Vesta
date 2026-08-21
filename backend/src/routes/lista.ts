import { Router } from 'express';
import * as controller from '../controllers/shopping.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import {
  addShoppingSchema,
  copySuggestionSchema,
  createListSchema,
  purchaseSchema,
  updateListSchema,
  updateShoppingSchema,
} from '../validations/shopping.validation.js';

const router = Router();
router.use(authenticate);

// Sugerencias (calculadas, no son una lista). Van antes que "/lists/:id" no
// haga falta, pero se agrupan acá arriba por claridad.
router.get('/suggestions', controller.listSuggestions);

// Listas
router.get('/lists', controller.listLists);
router.post('/lists', validate(createListSchema), controller.createList);
router.patch('/lists/:id', validate(updateListSchema), controller.updateList);
router.delete('/lists/:id', controller.removeList);
router.delete('/lists/:id/purchased', controller.clearPurchased);
router.post('/lists/:id/items', validate(addShoppingSchema), controller.addItem);
// Pasar una sugerencia a esta lista.
router.post('/lists/:id/suggestions', validate(copySuggestionSchema), controller.copySuggestion);

// Ítems sueltos
router.patch('/items/:id', validate(updateShoppingSchema), controller.update);
router.post('/items/:id/purchase', validate(purchaseSchema), controller.purchase);
router.delete('/items/:id', controller.remove);

export default router;
