import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database.js';
import type { Household } from './Household.model.js';

export type RolHogar = 'owner' | 'member';

/** Usuario. Pertenece a un hogar (household_id). */
export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare email: string;
  /**
   * Hash de la contraseña. NULL en las cuentas creadas con Google que nunca
   * definieron una (pueden hacerlo después con "Olvidé mi contraseña").
   */
  declare passwordHash: CreationOptional<string | null>;
  /** `sub` de la cuenta de Google vinculada, si entró alguna vez con Google. */
  declare googleId: CreationOptional<string | null>;
  declare nombre: string;
  declare apellido: CreationOptional<string | null>;
  declare telefono: CreationOptional<string | null>;
  declare avatarUrl: CreationOptional<string | null>;
  /**
   * Cuándo aceptó la política de privacidad. Se guarda la fecha y no un
   * booleano: si la política cambia, hace falta saber qué versión aceptó cada
   * persona para poder volver a pedir el consentimiento.
   */
  declare politicaAceptadaEn: CreationOptional<Date | null>;
  /**
   * Hogar al que vuelve si sale (o la sacan) del hogar en el que está.
   *
   * Se guarda al aceptar una invitación. Sin esto, salir del hogar familiar
   * dejaba a la persona con una despensa vacía en vez de con la suya.
   */
  declare householdOrigenId: CreationOptional<number | null>;
  declare rolHogar: CreationOptional<RolHogar>;
  declare refreshToken: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  // Asociación (se completa en models/index.ts)
  declare household?: NonAttribute<Household>;
}

User.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    email: { type: DataTypes.STRING(180), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING(255), allowNull: true },
    googleId: { type: DataTypes.STRING(64), allowNull: true, unique: true },
    nombre: { type: DataTypes.STRING(120), allowNull: false },
    apellido: { type: DataTypes.STRING(120), allowNull: true },
    telefono: { type: DataTypes.STRING(40), allowNull: true },
    avatarUrl: { type: DataTypes.STRING(500), allowNull: true },
    politicaAceptadaEn: { type: DataTypes.DATE, allowNull: true },
    householdOrigenId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    rolHogar: {
      type: DataTypes.ENUM('owner', 'member'),
      allowNull: false,
      defaultValue: 'member',
    },
    refreshToken: { type: DataTypes.TEXT, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'users', modelName: 'User' },
);
