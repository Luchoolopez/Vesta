import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  updateMeSchema,
} from '../validations/auth.validation.js';

const router = Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh', validate(refreshSchema), authController.refresh);
router.get('/me', authenticate, authController.me);
router.patch('/me', authenticate, validate(updateMeSchema), authController.updateMe);

export default router;
