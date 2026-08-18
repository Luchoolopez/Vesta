import { Router } from 'express';
import * as controller from '../controllers/shopping.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import {
  addShoppingSchema,
  purchaseSchema,
  updateShoppingSchema,
} from '../validations/shopping.validation.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', validate(addShoppingSchema), controller.add);
// Va antes que "/:id" o Express lo tomaría como un id llamado "purchased".
router.delete('/purchased', controller.clearPurchased);
router.patch('/:id', validate(updateShoppingSchema), controller.update);
router.post('/:id/purchase', validate(purchaseSchema), controller.purchase);
router.delete('/:id', controller.remove);

export default router;
