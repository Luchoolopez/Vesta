import { DataTypes } from 'sequelize';
import { config } from '../config/config.js';
import { sequelize } from '../config/database.js';
import { Household } from './Household.model.js';
import { HouseholdInvitation } from './HouseholdInvitation.model.js';
import { PasswordResetToken } from './PasswordResetToken.model.js';
import { ActivityLog } from './ActivityLog.model.js';
import { User } from './User.model.js';
import { Location } from './Location.model.js';
import { Product } from './Product.model.js';
import { PantryItem } from './PantryItem.model.js';
import { ShoppingList } from './ShoppingList.model.js';
import { ShoppingListItem } from './ShoppingListItem.model.js';
import { ConsumptionLog } from './ConsumptionLog.model.js';
import { Recipe } from './Recipe.model.js';
import { NutritionProfile } from './NutritionProfile.model.js';
import { MealPlan } from './MealPlan.model.js';
import { MealPlanMeal } from './MealPlanMeal.model.js';
import { WeightLog } from './WeightLog.model.js';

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

User.hasMany(PasswordResetToken, {
  foreignKey: 'userId',
  as: 'resetTokens',
  onDelete: 'CASCADE',
});
PasswordResetToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Household.hasMany(ActivityLog, { foreignKey: 'householdId', as: 'activity', onDelete: 'CASCADE' });
ActivityLog.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });
// Si la persona se va, el movimiento queda: por eso SET NULL y no CASCADE.
User.hasMany(ActivityLog, { foreignKey: 'userId', as: 'activity', onDelete: 'SET NULL' });
ActivityLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Household.hasMany(Recipe, { foreignKey: 'householdId', as: 'recipes', onDelete: 'CASCADE' });
Recipe.belongsTo(Household, { foreignKey: 'householdId', as: 'household' });

// Dieta: es de cada persona, no del hogar. Si la cuenta se borra, se va todo.
User.hasOne(NutritionProfile, {
  foreignKey: 'userId',
  as: 'nutritionProfile',
  onDelete: 'CASCADE',
});
NutritionProfile.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(MealPlan, { foreignKey: 'userId', as: 'mealPlans', onDelete: 'CASCADE' });
MealPlan.belongsTo(User, { foreignKey: 'userId', as: 'user' });

MealPlan.hasMany(MealPlanMeal, { foreignKey: 'planId', as: 'comidas', onDelete: 'CASCADE' });
MealPlanMeal.belongsTo(MealPlan, { foreignKey: 'planId', as: 'plan' });

User.hasMany(WeightLog, { foreignKey: 'userId', as: 'pesos', onDelete: 'CASCADE' });
WeightLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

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

/**
 * Agrega una columna que llegó después que su tabla. `sync()` sin alter no
 * agrega columnas a tablas existentes, así que se hace acá. Idempotente: si la
 * tabla no existe (instalación nueva, la crea `sync`) o la columna ya está, no
 * hace nada.
 */
async function asegurarColumna(
  tabla: string,
  columna: string,
  definicion: Parameters<ReturnType<typeof sequelize.getQueryInterface>['addColumn']>[2],
): Promise<void> {
  const qi = sequelize.getQueryInterface();
  const tablas = await qi.showAllTables();
  if (!tablas.includes(tabla)) return;

  const columnas = await qi.describeTable(tabla);
  if (columna in columnas) return;

  await qi.addColumn(tabla, columna, definicion);
  console.log(`✅ ${tabla}.${columna} agregada`);
}

/** Columnas de la dieta que se sumaron después de crear sus tablas. */
async function migrarDieta(): Promise<void> {
  await asegurarColumna('meal_plan_meals', 'descontado', { type: DataTypes.JSON, allowNull: true });
  await asegurarColumna('meal_plan_meals', 'pasos_porciones', {
    type: DataTypes.INTEGER,
    allowNull: true,
  });
  await asegurarColumna('nutrition_profiles', 'porciones', {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
  });
}

/**
 * Login con Google: las cuentas creadas así no tienen contraseña, así que
 * `password_hash` pasa a aceptar NULL, y se agrega `google_id` para reconocer
 * la cuenta aunque después cambie el email.
 */
async function migrarLoginGoogle(): Promise<void> {
  await asegurarColumna('users', 'google_id', {
    type: DataTypes.STRING(64),
    allowNull: true,
    unique: true,
  });

  const qi = sequelize.getQueryInterface();
  const tablas = await qi.showAllTables();
  if (!tablas.includes('users')) return;

  const columnas = await qi.describeTable('users');
  if (columnas.password_hash && !columnas.password_hash.allowNull) {
    await qi.changeColumn('users', 'password_hash', {
      type: DataTypes.STRING(255),
      allowNull: true,
    });
    console.log('✅ users.password_hash ahora acepta NULL');
  }
}

/**
 * Alinea los modelos con la base.
 *
 * **La fuente de verdad del schema es `db/init-01.sql`**, no esto.
 * `sync({ alter })` quedó desactivado por defecto porque recreaba los índices
 * en cada arranque sin borrar los viejos: `users` había juntado 34 índices y
 * `household_invitations` 21 (19 UNIQUE duplicados sobre `codigo`). MySQL
 * admite 64 por tabla, así que era cuestión de tiempo para que reventara.
 *
 * Con `DB_SYNC=alter` se puede reactivar puntualmente en desarrollo, pero
 * después conviene reflejar el cambio en el SQL y recrear la base limpia.
 */
export async function syncModels(): Promise<void> {
  await backfillShoppingLists();
  await migrarDieta();
  await migrarLoginGoogle();

  if (config.db.sync === 'alter') {
    console.warn('⚠️  DB_SYNC=alter: Sequelize va a modificar el schema. No usar en producción.');
    await sequelize.sync({ alter: true });
  } else {
    // Solo crea lo que falte; nunca toca ni recrea lo que ya existe.
    await sequelize.sync();
  }

  console.log('✅ Modelos sincronizados');
}

export {
  sequelize,
  Household,
  HouseholdInvitation,
  PasswordResetToken,
  ActivityLog,
  User,
  Location,
  Product,
  PantryItem,
  ShoppingList,
  ShoppingListItem,
  ConsumptionLog,
  Recipe,
  NutritionProfile,
  MealPlan,
  MealPlanMeal,
  WeightLog,
};
