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

/** Stock de un producto en la despensa del hogar. */
export class PantryItem extends Model<
  InferAttributes<PantryItem>,
  InferCreationAttributes<PantryItem>
> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare productId: number;
  declare cantidad: CreationOptional<number>;
  declare cantidadMinima: CreationOptional<number>;
  declare fechaVencimiento: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  declare product?: NonAttribute<Product>;
}

PantryItem.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    productId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    cantidad: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      // DECIMAL vuelve como string en Sequelize; lo devolvemos como número.
      get(): number {
        return Number(this.getDataValue('cantidad'));
      },
    },
    cantidadMinima: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      get(): number {
        return Number(this.getDataValue('cantidadMinima'));
      },
    },
    fechaVencimiento: { type: DataTypes.DATEONLY, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'pantry_items',
    modelName: 'PantryItem',
    indexes: [
      // Un producto tiene una sola fila de stock por hogar.
      { unique: true, fields: ['household_id', 'product_id'], name: 'uniq_pantry_product_household' },
    ],
  },
);
