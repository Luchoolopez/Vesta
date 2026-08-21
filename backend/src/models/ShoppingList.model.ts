import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database.js';
import type { ShoppingListItem } from './ShoppingListItem.model.js';

/**
 * Una lista de compras del hogar ("Compras Semanales", "Asado del Domingo"…).
 *
 * Un hogar puede tener varias. Las sugerencias automáticas (productos por vencer
 * o bajo el mínimo) NO son una lista: se calculan al vuelo en
 * `suggestion.service` y por eso no tienen fila acá.
 */
export class ShoppingList extends Model<
  InferAttributes<ShoppingList>,
  InferCreationAttributes<ShoppingList>
> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare nombre: string;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  declare items?: NonAttribute<ShoppingListItem[]>;
}

ShoppingList.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    nombre: { type: DataTypes.STRING(80), allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'shopping_lists', modelName: 'ShoppingList' },
);
