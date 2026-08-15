import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database.js';
import type { Location } from './Location.model.js';

/** Unidades soportadas para un producto. */
export const UNIDADES = [
  'unidad',
  'paquete',
  'lata',
  'kg',
  'g',
  'litro',
  'ml',
  'botella',
  'caja',
  'docena',
] as const;
export type Unidad = (typeof UNIDADES)[number];

/** Producto del catálogo del hogar. */
export class Product extends Model<InferAttributes<Product>, InferCreationAttributes<Product>> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare locationId: CreationOptional<number | null>;
  declare nombre: string;
  declare unidad: CreationOptional<Unidad>;
  declare barcode: CreationOptional<string | null>;
  declare imagenUrl: CreationOptional<string | null>;
  declare infoNutricional: CreationOptional<Record<string, unknown> | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  declare location?: NonAttribute<Location | null>;
}

Product.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    locationId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    nombre: { type: DataTypes.STRING(120), allowNull: false },
    unidad: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'unidad' },
    barcode: { type: DataTypes.STRING(64), allowNull: true },
    imagenUrl: { type: DataTypes.STRING(500), allowNull: true },
    infoNutricional: { type: DataTypes.JSON, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'products',
    modelName: 'Product',
    indexes: [
      // Un mismo código de barras no se repite dentro del hogar (NULL permitido).
      { unique: true, fields: ['household_id', 'barcode'], name: 'uniq_product_barcode_household' },
    ],
  },
);
