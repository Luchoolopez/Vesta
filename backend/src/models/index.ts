import { isDev } from '../config/config.js';
import { sequelize } from '../config/database.js';
import { Household } from './Household.model.js';
import { User } from './User.model.js';

// ===== Asociaciones =====
Household.hasMany(User, { foreignKey: 'householdId', as: 'members', onDelete: 'CASCADE' });
User.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

export async function syncModels(): Promise<void> {
  await sequelize.sync({ alter: isDev });
  console.log('✅ Modelos sincronizados');
}

export { sequelize, Household, User };
