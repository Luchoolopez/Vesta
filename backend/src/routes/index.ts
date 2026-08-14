import { Router } from 'express';
import healthRouter from './health.js';
import authRouter from './auth.js';
import hogarRouter from './hogar.js';

/** Monta todos los routers bajo /api. Se irán sumando por fase. */
const router = Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/household', hogarRouter);
// Fase 2+: router.use('/categories', categoryRouter);
// router.use('/products', productRouter);
// router.use('/pantry', pantryRouter);
// router.use('/shopping', shoppingRouter);
// router.use('/recipes', recipeRouter);

export default router;
