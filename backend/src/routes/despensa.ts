import { Router } from 'express';
import * as controller from '../controllers/pantry.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import {
  addPantrySchema,
  updatePantrySchema,
  adjustPantrySchema,
  bulkPantrySchema,
} from '../validations/pantry.validation.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', validate(addPantrySchema), controller.add);
// Va antes de '/:id' para que "bulk" no se tome como un id.
router.post('/bulk', validate(bulkPantrySchema), controller.addMany);
router.get('/:id', controller.getById);
router.patch('/:id', validate(updatePantrySchema), controller.update);
router.post('/:id/adjust', validate(adjustPantrySchema), controller.adjust);
router.delete('/:id', controller.remove);

export default router;
