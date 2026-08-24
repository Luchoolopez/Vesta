import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database.js';
import type { User } from './User.model.js';

/** Qué pasó. Se guarda el verbo, no una frase: el texto se arma al mostrarlo. */
export const ACCIONES = [
  'producto_creado',
  'producto_editado',
  'producto_borrado',
  'stock_repuesto',
  'stock_consumido',
  'comprado',
  'recibo_cargado',
  'miembro_entro',
  'miembro_salio',
] as const;

export type AccionActividad = (typeof ACCIONES)[number];

/**
 * Historial de movimientos del hogar.
 *
 * En un hogar compartido, "¿quién se comió el queso?" y "¿esto ya lo compró
 * alguien?" son preguntas reales. Sin registro no hay forma de contestarlas.
 *
 * Se guarda `actor_nombre` además del `user_id` a propósito: si esa persona
 * después se va del hogar, el historial tiene que seguir diciendo quién hizo
 * qué en vez de quedar en "alguien".
 */
export class ActivityLog extends Model<
  InferAttributes<ActivityLog>,
  InferCreationAttributes<ActivityLog>
> {
  declare id: CreationOptional<number>;
  declare householdId: number;
  declare userId: CreationOptional<number | null>;
  declare actorNombre: string;
  declare accion: AccionActividad;
  /** Sobre qué fue: el nombre del producto, del miembro, etc. */
  declare objeto: string;
  /** Cuánto, cuando aplica (repuso 3, consumió 1). */
  declare cantidad: CreationOptional<number | null>;
  declare readonly createdAt: CreationOptional<Date>;

  declare user?: NonAttribute<User | null>;
}

ActivityLog.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    householdId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    actorNombre: { type: DataTypes.STRING(120), allowNull: false },
    accion: { type: DataTypes.ENUM(...ACCIONES), allowNull: false },
    objeto: { type: DataTypes.STRING(200), allowNull: false },
    cantidad: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      get(): number | null {
        const v = this.getDataValue('cantidad');
        return v === null || v === undefined ? null : Number(v);
      },
    },
    createdAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'activity_logs',
    modelName: 'ActivityLog',
    // Un movimiento pasó y no se edita.
    updatedAt: false,
  },
);
