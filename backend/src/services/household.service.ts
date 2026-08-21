import { randomBytes } from 'node:crypto';
import { sequelize, Household, HouseholdInvitation, User } from '../models/index.js';
import { DIAS_VIGENCIA_INVITACION } from '../models/HouseholdInvitation.model.js';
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

/** Alfabeto sin caracteres ambiguos (0/O, 1/I/L) para códigos dictables. */
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generarCodigo(): string {
  const bytes = randomBytes(8);
  return [...bytes].map((b) => ALFABETO[b % ALFABETO.length]).join('');
}

function toPublic(inv: HouseholdInvitation) {
  return {
    id: inv.id,
    email: inv.email,
    codigo: inv.codigo,
    estado: inv.estado,
    expiraEn: inv.expiraEn,
    vencida: inv.vencida,
  };
}

/**
 * Crea (o reutiliza) una invitación pendiente para ese email.
 *
 * No manda mail: todavía no hay proveedor configurado. Devuelve el código para
 * que quien invita lo comparta como quiera.
 */
export async function invite(householdId: number, invitedByUserId: number, email: string) {
  const existente = await User.findOne({ where: { email } });
  if (existente?.householdId === householdId) {
    throw AppError.badRequest('Esa persona ya forma parte del hogar');
  }

  const pendiente = await HouseholdInvitation.findOne({
    where: { householdId, email, estado: 'pendiente' },
  });

  // Si ya hay una pendiente y sigue vigente, se reusa (no acumula códigos).
  if (pendiente && !pendiente.vencida) return toPublic(pendiente);

  if (pendiente) await pendiente.update({ estado: 'cancelada' });

  const expiraEn = new Date(Date.now() + DIAS_VIGENCIA_INVITACION * 24 * 60 * 60 * 1000);
  const invitacion = await HouseholdInvitation.create({
    householdId,
    invitedByUserId,
    email,
    codigo: generarCodigo(),
    expiraEn,
  });

  return toPublic(invitacion);
}

/** Invitaciones pendientes del hogar, de la más nueva a la más vieja. */
export async function listInvitations(householdId: number) {
  const invitaciones = await HouseholdInvitation.findAll({
    where: { householdId, estado: 'pendiente' },
    order: [['createdAt', 'DESC']],
  });
  return invitaciones.map(toPublic);
}

/** Cancela una invitación pendiente del propio hogar. */
export async function cancelInvitation(householdId: number, id: number) {
  const invitacion = await HouseholdInvitation.findOne({ where: { id, householdId } });
  if (!invitacion) throw AppError.notFound('Invitación no encontrada');
  if (invitacion.estado !== 'pendiente') {
    throw AppError.badRequest('Esa invitación ya no está pendiente');
  }

  await invitacion.update({ estado: 'cancelada' });
  return toPublic(invitacion);
}

/**
 * Une al usuario autenticado al hogar de la invitación.
 *
 * OJO: el usuario deja su hogar anterior. Si era el único miembro, ese hogar
 * queda sin gente (con su despensa); no se borra nada para no perder datos.
 */
export async function acceptInvitation(userId: number, codigo: string) {
  const invitacion = await HouseholdInvitation.findOne({
    where: { codigo: codigo.trim().toUpperCase() },
  });
  if (!invitacion || invitacion.estado !== 'pendiente') {
    throw AppError.badRequest('El código no es válido');
  }
  if (invitacion.vencida) throw AppError.badRequest('El código ya venció');

  const user = await User.findByPk(userId);
  if (!user) throw AppError.unauthorized('Usuario no encontrado');
  if (user.householdId === invitacion.householdId) {
    throw AppError.badRequest('Ya formás parte de ese hogar');
  }

  await sequelize.transaction(async (t) => {
    await user.update(
      { householdId: invitacion.householdId, rolHogar: 'member' },
      { transaction: t },
    );
    await invitacion.update({ estado: 'aceptada' }, { transaction: t });
  });

  // Fuera de la transacción a propósito: `getWithMembers` abre su propia
  // conexión del pool, así que adentro no vería los cambios sin commitear y
  // devolvería el hogar sin el miembro recién agregado.
  return getWithMembers(invitacion.householdId);
}
