import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database.js';
import type { Product } from './Product.model.js';

export type OrigenLista = 'manual' | 'auto' | 'prediccion';

/** Ítem de una lista de compras. Puede venir de un producto o ser texto libre. */
export class ShoppingListItem extends Model<
  InferAttributes<ShoppingListItem>,
  InferCreationAttributes<ShoppingListItem>
> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  /** Lista a la que pertenece. Un ítem vive en una sola lista. */
  declare listId: number;
  declare productId: CreationOptional<number | null>;
  /**
   * Ubicación del ítem cuando se carga a mano (sin producto detrás). Si el ítem
   * viene de un producto, la ubicación se toma de ese producto.
   */
  declare locationId: CreationOptional<number | null>;
  declare nombre: string;
  declare cantidad: CreationOptional<number>;
  declare comprado: CreationOptional<boolean>;
  /** true si al comprarlo se sumó a la despensa (lo muestra la lista). */
  declare repuesto: CreationOptional<boolean>;
  declare origen: CreationOptional<OrigenLista>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  declare product?: NonAttribute<Product | null>;
}

ShoppingListItem.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    listId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    productId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    locationId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    nombre: { type: DataTypes.STRING(120), allowNull: false },
    cantidad: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 1,
      get(): number {
        return Number(this.getDataValue('cantidad'));
      },
    },
    comprado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    repuesto: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    origen: {
      type: DataTypes.ENUM('manual', 'auto', 'prediccion'),
      allowNull: false,
      defaultValue: 'manual',
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'shopping_list_items', modelName: 'ShoppingListItem' },
);
