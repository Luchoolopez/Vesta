import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database.js';

/** Minutos que vive un código de recuperación. */
export const MINUTOS_VIGENCIA_RESET = 30;

/**
 * Código para restablecer la contraseña.
 *
 * Se guarda el **hash** del código, no el código: si alguien llega a leer la
 * base, no puede usar los pendientes para entrar a las cuentas. Es el mismo
 * criterio que con las contraseñas.
 */
export class PasswordResetToken extends Model<
  InferAttributes<PasswordResetToken>,
  InferCreationAttributes<PasswordResetToken>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare tokenHash: string;
  declare expiraEn: Date;
  /** Cuándo se usó. Queda registrado para que sea de un solo uso. */
  declare usadoEn: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  /** Calculado: no es una columna. */
  get vencido(): NonAttribute<boolean> {
    return this.expiraEn.getTime() < Date.now();
  }
}

PasswordResetToken.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    tokenHash: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    expiraEn: { type: DataTypes.DATE, allowNull: false },
    usadoEn: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'password_reset_tokens', modelName: 'PasswordResetToken' },
);
