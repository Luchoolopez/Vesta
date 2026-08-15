import { Router } from 'express';
import healthRouter from './health.js';
import authRouter from './auth.js';
import hogarRouter from './hogar.js';
import ubicacionesRouter from './ubicaciones.js';
import productosRouter from './productos.js';
import despensaRouter from './despensa.js';
import listaRouter from './lista.js';
import recetasRouter from './recetas.js';

/** Monta todos los routers bajo /api. Se irán sumando por fase. */
const router = Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/household', hogarRouter);
router.use('/locations', ubicacionesRouter);
router.use('/products', productosRouter);
router.use('/pantry', despensaRouter);
router.use('/shopping', listaRouter);
router.use('/recipes', recetasRouter);

export default router;
