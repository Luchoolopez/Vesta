import { isDev } from '../config/config.js';
import { sequelize } from '../config/database.js';
import { Household } from './Household.model.js';
import { HouseholdInvitation } from './HouseholdInvitation.model.js';
import { User } from './User.model.js';
import { Location } from './Location.model.js';
import { Product } from './Product.model.js';
import { PantryItem } from './PantryItem.model.js';
import { ShoppingListItem } from './ShoppingListItem.model.js';
import { ConsumptionLog } from './ConsumptionLog.model.js';
import { Recipe } from './Recipe.model.js';

// ===== Asociaciones =====
Household.hasMany(User, { foreignKey: 'householdId', as: 'members', onDelete: 'CASCADE' });
User.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

Household.hasMany(Location, { foreignKey: 'householdId', as: 'locations', onDelete: 'CASCADE' });
Location.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

Household.hasMany(Product, { foreignKey: 'householdId', as: 'products', onDelete: 'CASCADE' });
Product.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

Location.hasMany(Product, { foreignKey: 'locationId', as: 'products', onDelete: 'SET NULL' });
Product.belongsTo(Location, { foreignKey: 'locationId', as: 'location' });

Household.hasMany(PantryItem, { foreignKey: 'householdId', as: 'pantryItems', onDelete: 'CASCADE' });
PantryItem.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

Product.hasOne(PantryItem, { foreignKey: 'productId', as: 'pantryItem', onDelete: 'CASCADE' });
PantryItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Household.hasMany(ShoppingListItem, {
  foreignKey: 'householdId',
  as: 'shoppingItems',
  onDelete: 'CASCADE',
});
ShoppingListItem.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });
Product.hasMany(ShoppingListItem, {
  foreignKey: 'productId',
  as: 'shoppingItems',
  onDelete: 'SET NULL',
});
ShoppingListItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
Location.hasMany(ShoppingListItem, {
  foreignKey: 'locationId',
  as: 'shoppingItems',
  onDelete: 'SET NULL',
});
ShoppingListItem.belongsTo(Location, { foreignKey: 'locationId', as: 'location' });

Household.hasMany(ConsumptionLog, {
  foreignKey: 'householdId',
  as: 'consumptionLogs',
  onDelete: 'CASCADE',
});
ConsumptionLog.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });
Product.hasMany(ConsumptionLog, { foreignKey: 'productId', as: 'consumptionLogs', onDelete: 'CASCADE' });
ConsumptionLog.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Household.hasMany(HouseholdInvitation, {
  foreignKey: 'householdId',
  as: 'invitations',
  onDelete: 'CASCADE',
});
HouseholdInvitation.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

Household.hasMany(Recipe, { foreignKey: 'householdId', as: 'recipes', onDelete: 'CASCADE' });
Recipe.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

export async function syncModels(): Promise<void> {
  await sequelize.sync({ alter: isDev });
  console.log('✅ Modelos sincronizados');
}

export {
  sequelize,
  Household,
  HouseholdInvitation,
  User,
  Location,
  Product,
  PantryItem,
  ShoppingListItem,
  ConsumptionLog,
  Recipe,
};
