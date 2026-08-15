import { Router } from 'express';
import * as controller from '../controllers/product.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import { createProductSchema, updateProductSchema } from '../validations/product.validation.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', validate(createProductSchema), controller.create);
router.get('/:id', controller.getById);
router.patch('/:id', validate(updateProductSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
