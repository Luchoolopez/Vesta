import { Router } from 'express';
import * as controller from '../controllers/location.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import { createLocationSchema, updateLocationSchema } from '../validations/location.validation.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', validate(createLocationSchema), controller.create);
router.patch('/:id', validate(updateLocationSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
