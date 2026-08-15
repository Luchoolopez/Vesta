import { isDev } from '../config/config.js';
import { sequelize } from '../config/database.js';
import { Household } from './Household.model.js';
import { User } from './User.model.js';
import { Category } from './Category.model.js';
import { Product } from './Product.model.js';
import { PantryItem } from './PantryItem.model.js';
import { ShoppingListItem } from './ShoppingListItem.model.js';
import { ConsumptionLog } from './ConsumptionLog.model.js';
import { Recipe } from './Recipe.model.js';

// ===== Asociaciones =====
Household.hasMany(User, { foreignKey: 'householdId', as: 'members', onDelete: 'CASCADE' });
User.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

Household.hasMany(Category, { foreignKey: 'householdId', as: 'categories', onDelete: 'CASCADE' });
Category.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

Household.hasMany(Product, { foreignKey: 'householdId', as: 'products', onDelete: 'CASCADE' });
Product.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products', onDelete: 'SET NULL' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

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

Household.hasMany(ConsumptionLog, {
  foreignKey: 'householdId',
  as: 'consumptionLogs',
  onDelete: 'CASCADE',
});
ConsumptionLog.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });
Product.hasMany(ConsumptionLog, { foreignKey: 'productId', as: 'consumptionLogs', onDelete: 'CASCADE' });
ConsumptionLog.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Household.hasMany(Recipe, { foreignKey: 'householdId', as: 'recipes', onDelete: 'CASCADE' });
Recipe.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

export async function syncModels(): Promise<void> {
  await sequelize.sync({ alter: isDev });
  console.log('✅ Modelos sincronizados');
}

export {
  sequelize,
  Household,
  User,
  Category,
  Product,
  PantryItem,
  ShoppingListItem,
  ConsumptionLog,
  Recipe,
};
