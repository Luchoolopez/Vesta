import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import {
  registerSchema,
  loginSchema,
  googleSchema,
  refreshSchema,
  updateMeSchema,
  deleteAccountSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validations/auth.validation.js';
import { passwordResetLimiter, loginLimiter } from '../config/rateLimit.js';

const router = Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', loginLimiter, validate(loginSchema), authController.login);
router.post('/google', loginLimiter, validate(googleSchema), authController.google);
router.post('/refresh', validate(refreshSchema), authController.refresh);
router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword,
);
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword,
);

router.get('/me', authenticate, authController.me);
router.patch('/me', authenticate, validate(updateMeSchema), authController.updateMe);
router.delete('/me', authenticate, validate(deleteAccountSchema), authController.deleteAccount);

export default router;
