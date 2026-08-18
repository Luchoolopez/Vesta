import { Router } from 'express';
import * as householdController from '../controllers/household.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import {
  inviteSchema,
  acceptInvitationSchema,
} from '../validations/household.validation.js';

const router = Router();

router.get('/', authenticate, householdController.getMine);

router.get('/invitations', authenticate, householdController.listInvitations);
router.post('/invitations', authenticate, validate(inviteSchema), householdController.invite);
router.delete('/invitations/:id', authenticate, householdController.cancelInvitation);
router.post(
  '/invitations/accept',
  authenticate,
  validate(acceptInvitationSchema),
  householdController.acceptInvitation,
);

export default router;
