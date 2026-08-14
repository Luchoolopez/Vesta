import { Router } from 'express';
import { sequelize } from '../config/database.js';

const router = Router();

router.get('/', async (_req, res) => {
  let db = 'down';
  try {
    await sequelize.authenticate();
    db = 'up';
  } catch {
    db = 'down';
  }

  res.json({
    status: 'ok',
    service: 'midespensa-backend',
    db,
    timestamp: new Date().toISOString(),
  });
});

export default router;
