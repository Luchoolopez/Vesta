import { Router } from 'express';
import * as householdController from '../controllers/household.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import {
  inviteSchema,
  acceptInvitationSchema,
  codigoSchema,
} from '../validations/household.validation.js';

const router = Router();

router.get('/', authenticate, householdController.getMine);

router.get('/invitations', authenticate, householdController.listInvitations);
// Las que me llegaron a mí (para el modal de invitación recibida).
router.get('/invitations/mine', authenticate, householdController.myInvitations);
// Ver a qué hogar entraría, antes de decidir. No cambia nada.
router.get('/invitations/preview', authenticate, householdController.previewInvitation);
router.post('/invitations', authenticate, validate(inviteSchema), householdController.invite);
router.delete('/invitations/:id', authenticate, householdController.cancelInvitation);
router.post(
  '/invitations/reject',
  authenticate,
  validate(codigoSchema),
  householdController.rejectInvitation,
);
router.delete('/members/:id', authenticate, householdController.removeMember);
router.post('/leave', authenticate, householdController.leaveHousehold);
router.post(
  '/invitations/accept',
  authenticate,
  validate(acceptInvitationSchema),
  householdController.acceptInvitation,
);

export default router;
