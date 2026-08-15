import { Router } from 'express';
import * as controller from '../controllers/shopping.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import { addShoppingSchema, updateShoppingSchema } from '../validations/shopping.validation.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', validate(addShoppingSchema), controller.add);
router.patch('/:id', validate(updateShoppingSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
