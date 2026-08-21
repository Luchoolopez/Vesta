import { Router } from 'express';
import * as controller from '../controllers/alert.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);

export default router;
