import type { Transaction } from 'sequelize';
import { ActivityLog, User } from '../models/index.js';
import type { AccionActividad } from '../models/ActivityLog.model.js';
import { parsePagination, buildPage } from '../utils/pagination.js';

export interface RegistrarInput {
  householdId: number;
  userId: number;
  accion: AccionActividad;
  objeto: string;
  cantidad?: number | null;
}

/**
 * Anota un movimiento en el historial del hogar.
 *
 * **Nunca tira.** Es un registro, no parte de la operación: si falla escribir el
 * historial no tiene por qué fallar la compra ni el alta del producto. Se avisa
 * por consola y se sigue.
 */
export async function registrar(input: RegistrarInput, t?: Transaction): Promise<void> {
  try {
    const user = await User.findByPk(input.userId, {
      attributes: ['id', 'nombre', 'apellido'],
      transaction: t,
    });

    await ActivityLog.create(
      {
        householdId: input.householdId,
        userId: input.userId,
        // Se copia el nombre: si mañana se va del hogar, el historial sigue
        // diciendo quién fue.
        actorNombre: user ? [user.nombre, user.apellido].filter(Boolean).join(' ') : 'Alguien',
        accion: input.accion,
        objeto: input.objeto.slice(0, 200),
        cantidad: input.cantidad ?? null,
      },
      { transaction: t },
    );
  } catch (err) {
    console.error('No se pudo registrar la actividad:', err);
  }
}

/** Historial del hogar, lo más nuevo primero. */
export async function list(householdId: number, query: { page?: number; limit?: number }) {
  const { page, limit, offset } = parsePagination(query);

  const { rows, count } = await ActivityLog.findAndCountAll({
    where: { householdId },
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  return buildPage(
    rows.map((r) => ({
      id: r.id,
      actor: r.actorNombre,
      accion: r.accion,
      objeto: r.objeto,
      cantidad: r.cantidad,
      fecha: r.createdAt,
    })),
    count,
    page,
    limit,
  );
}
