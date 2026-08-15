import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
} from 'sequelize';
import { sequelize } from '../config/database.js';

/** Registro de consumo: cuánto se descontó de un producto y cuándo. Base para predicción. */
export class ConsumptionLog extends Model<
  InferAttributes<ConsumptionLog>,
  InferCreationAttributes<ConsumptionLog>
> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare productId: number;
  declare cantidad: CreationOptional<number>;
  declare readonly createdAt: CreationOptional<Date>;
}

ConsumptionLog.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    productId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    cantidad: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      get(): number {
        return Number(this.getDataValue('cantidad'));
      },
    },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'consumption_logs', modelName: 'ConsumptionLog', updatedAt: false },
);
