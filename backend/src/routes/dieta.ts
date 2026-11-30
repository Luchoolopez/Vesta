import { Router } from 'express';
import * as controller from '../controllers/diet.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validateSchema.middleware.js';
import { aiMealStepsLimiter, aiMealSwapLimiter, aiPlanLimiter } from '../config/rateLimit.js';
import {
  addPlanShoppingSchema,
  nutritionProfileSchema,
  swapMealSchema,
  updateMealSchema,
  weightLogSchema,
} from '../validations/diet.validation.js';

const router = Router();
router.use(authenticate);

// Perfil nutricional (cuestionario)
router.get('/profile', controller.getProfile);
router.put('/profile', validate(nutritionProfileSchema), controller.saveProfile);

// Seguimiento del peso
router.get('/weight', controller.getWeight);
router.post('/weight', validate(weightLogSchema), controller.addWeight);
router.delete('/weight/:id', controller.removeWeight);

// Plan semanal
router.get('/plan', controller.getPlan);
router.post('/plan/generate', aiPlanLimiter, controller.generatePlan);
router.get('/plan/shopping', controller.getShopping);
router.post('/plan/shopping', validate(addPlanShoppingSchema), controller.addShopping);

// Comidas del plan (seguimiento + receta bajo demanda)
router.get('/meals/:id', controller.getMeal);
router.patch('/meals/:id', validate(updateMealSchema), controller.updateMeal);
router.post('/meals/:id/steps', aiMealStepsLimiter, controller.generateMealSteps);
router.post('/meals/:id/swap', aiMealSwapLimiter, validate(swapMealSchema), controller.swapMeal);

export default router;
