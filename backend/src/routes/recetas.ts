import { Router } from 'express';
import * as controller from '../controllers/recipe.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { aiSuggestLimiter } from '../config/rateLimit.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/suggest', aiSuggestLimiter, controller.suggest);
// Va después de /suggest para que no lo tome como un id.
router.get('/:id', controller.getById);

export default router;
