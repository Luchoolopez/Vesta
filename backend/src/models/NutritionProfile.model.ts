import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
} from 'sequelize';
import { sequelize } from '../config/database.js';

export const SEXOS = ['masculino', 'femenino', 'otro'] as const;
export type Sexo = (typeof SEXOS)[number];

export const ACTIVIDADES = ['sedentaria', 'ligera', 'moderada', 'intensa'] as const;
export type Actividad = (typeof ACTIVIDADES)[number];

export const OBJETIVOS = ['bajar', 'mantener', 'subir'] as const;
export type Objetivo = (typeof OBJETIVOS)[number];

/**
 * Perfil nutricional de una persona.
 *
 * Es **por usuario** y no por hogar, a diferencia del resto de la app: la
 * despensa se comparte, pero la dieta es de cada uno. El plan igual mira el
 * stock del hogar en el que esté la persona en ese momento.
 */
export class NutritionProfile extends Model<
  InferAttributes<NutritionProfile>,
  InferCreationAttributes<NutritionProfile>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare sexo: Sexo;
  declare edad: number;
  declare alturaCm: number;
  declare pesoKg: number;
  declare actividad: Actividad;
  declare objetivo: Objetivo;
  /** 3 (desayuno, almuerzo, cena) o 4 (+ merienda). */
  declare comidasPorDia: number;
  /**
   * Para cuántas personas se cocina. Las calorías siguen siendo por persona (la
   * dieta es de quien completó el perfil); esto multiplica las cantidades de la
   * receta, la lista de compras y lo que se descuenta de la Alacena.
   */
  declare porciones: CreationOptional<number>;
  /** Comidas o ingredientes que no le gustan ("Pescado", "Berenjena"). */
  declare noLeGustan: string[];
  /** Restricciones y alergias ("Vegetariano", "Sin TACC", "Maní"). */
  declare restricciones: string[];
  /**
   * Calorías diarias objetivo. Las calcula el backend (no la IA) al guardar,
   * para que sean deterministas y explicables.
   */
  declare caloriasObjetivo: number;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

NutritionProfile.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    sexo: { type: DataTypes.ENUM(...SEXOS), allowNull: false },
    edad: { type: DataTypes.INTEGER, allowNull: false },
    alturaCm: { type: DataTypes.INTEGER, allowNull: false },
    pesoKg: {
      type: DataTypes.DECIMAL(5, 1),
      allowNull: false,
      // DECIMAL vuelve como string en Sequelize; lo devolvemos como número.
      get(): number {
        return Number(this.getDataValue('pesoKg'));
      },
    },
    actividad: { type: DataTypes.ENUM(...ACTIVIDADES), allowNull: false },
    objetivo: { type: DataTypes.ENUM(...OBJETIVOS), allowNull: false },
    comidasPorDia: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 3 },
    porciones: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    noLeGustan: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    restricciones: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    caloriasObjetivo: { type: DataTypes.INTEGER, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'nutrition_profiles', modelName: 'NutritionProfile' },
);
