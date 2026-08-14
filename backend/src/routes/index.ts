import { Router } from 'express';
import healthRouter from './health.js';

/** Monta todos los routers bajo /api. Se irán sumando por fase. */
const router = Router();

router.use('/health', healthRouter);
// Fase 1+: router.use('/auth', authRouter);
// router.use('/household', householdRouter);
// router.use('/categories', categoryRouter);
// router.use('/products', productRouter);
// router.use('/pantry', pantryRouter);
// router.use('/shopping', shoppingRouter);
// router.use('/recipes', recipeRouter);

export default router;
