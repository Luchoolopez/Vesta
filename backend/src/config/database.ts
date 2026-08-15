import { Sequelize } from 'sequelize';
import { config, isDev } from './config.js';

const isTest = config.env === 'test';

/**
 * Instancia única de Sequelize.
 * - dev/prod → MySQL.
 * - test → SQLite en memoria (rápido y aislado; no toca la DB real).
 */
export const sequelize = isTest
  ? new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false,
      define: { underscored: true, timestamps: true },
    })
  : new Sequelize(config.db.name, config.db.user, config.db.password, {
      host: config.db.host,
      port: config.db.port,
      dialect: 'mysql',
      logging: isDev ? console.log : false,
      define: {
        underscored: true, // columnas snake_case
        timestamps: true,
      },
    });

export async function connectDatabase(): Promise<boolean> {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL conectado');
    return true;
  } catch (err) {
    if (isDev) console.warn(err instanceof Error ? err.message : err);
    return false;
  }
}
