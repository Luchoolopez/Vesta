import { Router } from 'express';
import * as householdController from '../controllers/household.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', authenticate, householdController.getMine);
// Post-MVP: POST /invite, POST /join (hogar compartido)

export default router;
