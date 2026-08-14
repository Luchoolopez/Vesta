import { createApp } from './app.js';
import { config } from './config/config.js';
import { connectDatabase } from './config/database.js';
import { syncModels } from './models/index.js';

async function bootstrap() {
  const connected = await connectDatabase(); // no frena el arranque si MySQL no está
  if (connected) await syncModels(); // crea/actualiza tablas en dev

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`🚀 Vesta backend en http://localhost:${config.port}`);
    console.log(`   Health: http://localhost:${config.port}/api/health`);
  });
}

bootstrap().catch((err) => {
  console.error('Fallo al arrancar el server:', err);
  process.exit(1);
});
