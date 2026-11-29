import { Router } from 'express';
import healthRouter from './health.js';
import authRouter from './auth.js';
import hogarRouter from './hogar.js';
import recibosRouter from './recibos.js';
import actividadRouter from './actividad.js';
import ubicacionesRouter from './ubicaciones.js';
import productosRouter from './productos.js';
import despensaRouter from './despensa.js';
import listaRouter from './lista.js';
import recetasRouter from './recetas.js';
import alertasRouter from './alertas.js';
import dietaRouter from './dieta.js';

const router = Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/household', hogarRouter);
router.use('/receipts', recibosRouter);
router.use('/activity', actividadRouter);
router.use('/locations', ubicacionesRouter);
router.use('/products', productosRouter);
router.use('/pantry', despensaRouter);
router.use('/shopping', listaRouter);
router.use('/recipes', recetasRouter);
router.use('/alerts', alertasRouter);
router.use('/diet', dietaRouter);

export default router;
