import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
} from 'sequelize';
import { sequelize } from '../config/database.js';

export const MOMENTOS = ['desayuno', 'almuerzo', 'merienda', 'cena'] as const;
export type Momento = (typeof MOMENTOS)[number];

/** Ingrediente con cantidad, para poder sumar lo que hay que comprar en la semana. */
export interface IngredientePlan {
  nombre: string;
  cantidad: number;
  unidad: string;
}

/**
 * Lo que se descontó de la Alacena al marcar la comida como hecha. Se guarda
 * para poder devolverlo exacto si la persona destilda la comida.
 */
export interface DescuentoStock {
  pantryItemId: number;
  /** En la unidad del producto en la Alacena (no la del plan). */
  cantidad: number;
  nombre: string;
  /** Registro de consumo creado, para borrarlo al deshacer. */
  consumptionLogId: number | null;
}

/** Una comida del plan: un día y un momento (desayuno, almuerzo...). */
export class MealPlanMeal extends Model<
  InferAttributes<MealPlanMeal>,
  InferCreationAttributes<MealPlanMeal>
> {
  declare id: CreationOptional<number>;
  declare planId: number;
  /** 0 = lunes … 6 = domingo. */
  declare dia: number;
  declare momento: Momento;
  declare titulo: string;
  declare descripcion: CreationOptional<string | null>;
  declare ingredientes: IngredientePlan[];
  /**
   * Pasos de la receta. Arrancan en `null` y se piden a la IA recién cuando la
   * persona abre la comida: generar 28 recetas completas de una sola vez
   * tardaba demasiado y la mayoría nunca se abre.
   */
  declare pasos: CreationOptional<string[] | null>;
  /**
   * Para cuántas porciones se escribieron los pasos ("batí los 6 huevos"). Si
   * después cambian las porciones del perfil, la receta se vuelve a pedir.
   */
  declare pasosPorciones: CreationOptional<number | null>;
  declare calorias: number;
  declare proteinasG: number;
  declare carbohidratosG: number;
  declare grasasG: number;
  declare tiempoMinutos: CreationOptional<number | null>;
  /** Seguimiento: la persona marcó que ya la comió. */
  declare completada: CreationOptional<boolean>;
  /** null si no se descontó nada (o la comida no está marcada). */
  declare descontado: CreationOptional<DescuentoStock[] | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealPlanMeal.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    planId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    dia: { type: DataTypes.INTEGER, allowNull: false },
    momento: { type: DataTypes.ENUM(...MOMENTOS), allowNull: false },
    titulo: { type: DataTypes.STRING(200), allowNull: false },
    descripcion: { type: DataTypes.STRING(300), allowNull: true },
    ingredientes: { type: DataTypes.JSON, allowNull: false },
    pasos: { type: DataTypes.JSON, allowNull: true },
    pasosPorciones: { type: DataTypes.INTEGER, allowNull: true },
    calorias: { type: DataTypes.INTEGER, allowNull: false },
    proteinasG: { type: DataTypes.INTEGER, allowNull: false },
    carbohidratosG: { type: DataTypes.INTEGER, allowNull: false },
    grasasG: { type: DataTypes.INTEGER, allowNull: false },
    tiempoMinutos: { type: DataTypes.INTEGER, allowNull: true },
    completada: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    descontado: { type: DataTypes.JSON, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'meal_plan_meals', modelName: 'MealPlanMeal' },
);
