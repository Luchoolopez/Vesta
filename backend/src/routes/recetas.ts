import { Router } from 'express';
import * as controller from '../controllers/recipe.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { aiSuggestLimiter } from '../config/rateLimit.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/suggest', aiSuggestLimiter, controller.suggest);

export default router;
