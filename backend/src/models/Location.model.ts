import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
} from 'sequelize';
import { sequelize } from '../config/database.js';

/**
 * Ubicación física donde se guarda la comida en la casa:
 * Heladera, Almacén, Freezer, Frutas y Verduras, Especias, Otros.
 * Scopeada por hogar.
 */
export class Location extends Model<InferAttributes<Location>, InferCreationAttributes<Location>> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare nombre: string;
  /** Slug del ícono que muestra la app (ver ICONOS_UBICACION). */
  declare icono: CreationOptional<string>;
  declare orden: CreationOptional<number>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  /** Solo en listados: cantidad de productos en esta ubicación (columna calculada). */
  declare productCount?: number;
}

/** Íconos disponibles para una ubicación (los del diseño). */
export const ICONOS_UBICACION = [
  'fridge',
  'pantry',
  'freezer',
  'produce',
  'spices',
  'other',
] as const;

Location.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    nombre: { type: DataTypes.STRING(80), allowNull: false },
    icono: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'other' },
    orden: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'locations', modelName: 'Location' },
);
