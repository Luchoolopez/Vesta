import { defineConfig } from 'vitest/config';

// Fuerza el entorno de test ANTES de que se importe la config (→ SQLite en memoria).
process.env.NODE_ENV = 'test';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
    // Los tests de servicios comparten una DB en memoria: sin paralelismo entre archivos.
    fileParallelism: false,
  },
});
