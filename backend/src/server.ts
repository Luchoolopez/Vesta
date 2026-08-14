import { createApp } from './app.js';
import { config } from './config/config.js';
import { connectDatabase } from './config/database.js';

async function bootstrap() {
  await connectDatabase(); // no frena el arranque si MySQL no está (Fase 0)

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`🚀 MiDespensa backend en http://localhost:${config.port}`);
    console.log(`   Health: http://localhost:${config.port}/api/health`);
  });
}

bootstrap().catch((err) => {
  console.error('Fallo al arrancar el server:', err);
  process.exit(1);
});
