import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database.js';
import type { MealPlanMeal } from './MealPlanMeal.model.js';

/**
 * Plan semanal de comidas de una persona (lunes a domingo).
 *
 * Se guarda solo el último: generar uno nuevo reemplaza al anterior. No hay
 * historial de planes porque nadie lo pidió y complica el modelo.
 */
export class MealPlan extends Model<InferAttributes<MealPlan>, InferCreationAttributes<MealPlan>> {
  declare id: CreationOptional<number>;
  declare userId: number;
  /** Lunes de la semana del plan (`YYYY-MM-DD`, zona del hogar). */
  declare semanaInicio: string;
  /** Objetivo con el que se generó (si después cambia el perfil, queda el original). */
  declare caloriasObjetivo: number;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  declare comidas?: NonAttribute<MealPlanMeal[]>;
}

MealPlan.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    semanaInicio: { type: DataTypes.DATEONLY, allowNull: false },
    caloriasObjetivo: { type: DataTypes.INTEGER, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'meal_plans', modelName: 'MealPlan' },
);
