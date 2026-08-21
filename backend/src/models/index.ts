import { DataTypes } from 'sequelize';
import { isDev } from '../config/config.js';
import { sequelize } from '../config/database.js';
import { Household } from './Household.model.js';
import { HouseholdInvitation } from './HouseholdInvitation.model.js';
import { User } from './User.model.js';
import { Location } from './Location.model.js';
import { Product } from './Product.model.js';
import { PantryItem } from './PantryItem.model.js';
import { ShoppingList } from './ShoppingList.model.js';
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

Household.hasMany(ShoppingList, {
  foreignKey: 'householdId',
  as: 'shoppingLists',
  onDelete: 'CASCADE',
});
ShoppingList.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

// Borrar una lista se lleva sus ítems: no tienen sentido sueltos.
ShoppingList.hasMany(ShoppingListItem, { foreignKey: 'listId', as: 'items', onDelete: 'CASCADE' });
ShoppingListItem.belongsTo(ShoppingList, { foreignKey: 'listId', as: 'list' });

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

/**
 * Reparte los ítems sueltos en una lista, para las bases que se crearon cuando
 * había UNA sola lista implícita por hogar.
 *
 * Corre **antes** de `sync`: si no, `sync({ alter })` intenta agregar `list_id`
 * como NOT NULL sobre filas que ya existen y falla. Acá la columna se agrega
 * nullable, se rellena, y recién después `sync` la deja NOT NULL sin nulos que
 * la violen. Es idempotente: si ya está migrado, no hace nada.
 */
async function backfillShoppingLists(): Promise<void> {
  const qi = sequelize.getQueryInterface();

  const tables = await qi.showAllTables();
  // Instalación nueva: no hay nada que migrar, `sync` crea todo bien.
  if (!tables.includes('shopping_list_items')) return;

  const columns = await qi.describeTable('shopping_list_items');
  if ('list_id' in columns) return;

  await ShoppingList.sync();
  await qi.addColumn('shopping_list_items', 'list_id', {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  });

  const [huerfanos] = await sequelize.query(
    'SELECT DISTINCT household_id FROM shopping_list_items WHERE list_id IS NULL',
  );

  for (const fila of huerfanos as { household_id: number }[]) {
    const lista = await ShoppingList.create({
      householdId: fila.household_id,
      nombre: 'Mi lista',
    });
    await sequelize.query(
      'UPDATE shopping_list_items SET list_id = ? WHERE household_id = ? AND list_id IS NULL',
      { replacements: [lista.id, fila.household_id] },
    );
  }

  // Ya no quedan nulos: recién ahora la columna puede endurecerse. `sync({ alter })`
  // no lo hace solo, así que sin esto la base quedaría más laxa que el modelo.
  await qi.changeColumn('shopping_list_items', 'list_id', {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  });

  console.log(`✅ Ítems de compra migrados a listas (${huerfanos.length} hogares)`);
}

export async function syncModels(): Promise<void> {
  await backfillShoppingLists();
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
  ShoppingList,
  ShoppingListItem,
  ConsumptionLog,
  Recipe,
};
