import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
} from 'sequelize';
import { sequelize } from '../config/database.js';

/** Receta generada por IA (o guardada). */
export class Recipe extends Model<InferAttributes<Recipe>, InferCreationAttributes<Recipe>> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare titulo: string;
  declare ingredientes: string[];
  declare pasos: string[];
  declare generadaPorIa: CreationOptional<boolean>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

Recipe.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    titulo: { type: DataTypes.STRING(200), allowNull: false },
    ingredientes: { type: DataTypes.JSON, allowNull: false },
    pasos: { type: DataTypes.JSON, allowNull: false },
    generadaPorIa: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'recipes', modelName: 'Recipe' },
);
