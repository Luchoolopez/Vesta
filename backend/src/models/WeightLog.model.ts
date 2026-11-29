import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
} from 'sequelize';
import { sequelize } from '../config/database.js';

/**
 * Un registro de peso de una persona. Uno por día: pesarse dos veces el mismo
 * día reemplaza el valor (la balanza de la mañana y la de la noche no son
 * datos distintos, son ruido).
 */
export class WeightLog extends Model<InferAttributes<WeightLog>, InferCreationAttributes<WeightLog>> {
  declare id: CreationOptional<number>;
  declare userId: number;
  /** `YYYY-MM-DD`, zona del hogar. */
  declare fecha: string;
  declare pesoKg: number;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

WeightLog.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    fecha: { type: DataTypes.DATEONLY, allowNull: false },
    pesoKg: {
      type: DataTypes.DECIMAL(5, 1),
      allowNull: false,
      // DECIMAL vuelve como string en Sequelize; lo devolvemos como número.
      get(): number {
        return Number(this.getDataValue('pesoKg'));
      },
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'weight_logs',
    modelName: 'WeightLog',
    indexes: [{ unique: true, fields: ['user_id', 'fecha'], name: 'uniq_weight_logs_user_fecha' }],
  },
);
