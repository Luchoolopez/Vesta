import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database.js';

export type EstadoInvitacion = 'pendiente' | 'aceptada' | 'cancelada' | 'rechazada';

/** Días que una invitación sigue siendo válida. */
export const DIAS_VIGENCIA_INVITACION = 7;

/**
 * Invitación a un hogar. Se crea con un `codigo` que la persona invitada usa
 * para unirse. Hoy el código se comparte a mano (no hay envío de emails); el
 * día que se conecte un proveedor, el flujo no cambia: solo se manda el mismo
 * código por mail.
 */
export class HouseholdInvitation extends Model<
  InferAttributes<HouseholdInvitation>,
  InferCreationAttributes<HouseholdInvitation>
> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare invitedByUserId: number;
  declare email: string;
  /** Cómo mostrarla en la lista de pendientes ("Tío Andrés"). Opcional. */
  declare nombre: CreationOptional<string | null>;
  declare codigo: string;
  declare estado: CreationOptional<EstadoInvitacion>;
  declare expiraEn: Date;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  /** Calculado: no es una columna. */
  get vencida(): NonAttribute<boolean> {
    return this.expiraEn.getTime() < Date.now();
  }
}

HouseholdInvitation.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    invitedByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    email: { type: DataTypes.STRING(180), allowNull: false },
    nombre: { type: DataTypes.STRING(120), allowNull: true },
    codigo: { type: DataTypes.STRING(12), allowNull: false, unique: true },
    estado: {
      type: DataTypes.ENUM('pendiente', 'aceptada', 'cancelada', 'rechazada'),
      allowNull: false,
      defaultValue: 'pendiente',
    },
    expiraEn: { type: DataTypes.DATE, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'household_invitations', modelName: 'HouseholdInvitation' },
);
