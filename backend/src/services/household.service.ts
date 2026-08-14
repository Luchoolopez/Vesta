import { Household, User } from '../models/index.js';
import { AppError } from '../utils/app.error.js';

/** Devuelve el hogar con sus miembros (sin datos sensibles). */
export async function getWithMembers(householdId: number) {
  const household = await Household.findByPk(householdId, {
    include: [
      {
        model: User,
        as: 'members',
        attributes: ['id', 'nombre', 'email', 'rolHogar'],
      },
    ],
  });

  if (!household) throw AppError.notFound('Hogar no encontrado');
  return household;
}
