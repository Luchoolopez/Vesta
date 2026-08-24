import { randomBytes } from 'node:crypto';
import { Op, type Transaction } from 'sequelize';
import { sequelize, Household, HouseholdInvitation, Location, Product, User } from '../models/index.js';
import { DIAS_VIGENCIA_INVITACION } from '../models/HouseholdInvitation.model.js';
import { AppError } from '../utils/app.error.js';
import { UBICACIONES_POR_DEFECTO } from './auth.service.js';

/** Devuelve el hogar con sus miembros (sin datos sensibles). */
export async function getWithMembers(householdId: number) {
  const household = await Household.findByPk(householdId, {
    include: [
      {
        model: User,
        as: 'members',
        attributes: ['id', 'nombre', 'apellido', 'email', 'rolHogar'],
      },
    ],
    order: [
      // La persona dueña primero, después por orden de llegada.
      [{ model: User, as: 'members' }, 'rolHogar', 'ASC'],
      [{ model: User, as: 'members' }, 'createdAt', 'ASC'],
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
    nombre: inv.nombre,
    email: inv.email,
    codigo: inv.codigo,
    estado: inv.estado,
    expiraEn: inv.expiraEn,
    vencida: inv.vencida,
  };
}

export interface InviteInput {
  email: string;
  /** Cómo llamar a la persona en la lista de pendientes ("Tío Andrés"). */
  nombre?: string | null;
}

/**
 * Crea (o reutiliza) una invitación pendiente para ese email.
 *
 * Todo va adentro de una transacción que **bloquea la fila del hogar**. Sin ese
 * bloqueo, dos personas del hogar invitando al mismo tiempo pasaban las dos el
 * chequeo de "ya hay una pendiente" y se creaban dos invitaciones con códigos
 * distintos para la misma persona. Está cubierto en household-concurrencia.test.
 */
export async function invite(householdId: number, invitedByUserId: number, input: InviteInput) {
  const email = input.email.trim().toLowerCase();

  return sequelize.transaction(async (t) => {
    // Serializa los invites de este hogar (los de otros hogares no se tocan).
    await Household.findByPk(householdId, { transaction: t, lock: t.LOCK.UPDATE });

    const existente = await User.findOne({ where: { email }, transaction: t });
    if (existente?.householdId === householdId) {
      throw AppError.badRequest('Esa persona ya forma parte del hogar');
    }

    const pendiente = await HouseholdInvitation.findOne({
      where: { householdId, email, estado: 'pendiente' },
      transaction: t,
    });

    // Si ya hay una vigente se reusa: no tiene sentido darle dos códigos.
    if (pendiente && !pendiente.vencida) {
      if (input.nombre && input.nombre !== pendiente.nombre) {
        await pendiente.update({ nombre: input.nombre }, { transaction: t });
      }
      return toPublic(pendiente);
    }

    if (pendiente) await pendiente.update({ estado: 'cancelada' }, { transaction: t });

    const invitacion = await HouseholdInvitation.create(
      {
        householdId,
        invitedByUserId,
        email,
        nombre: input.nombre?.trim() || null,
        codigo: generarCodigo(),
        expiraEn: new Date(Date.now() + DIAS_VIGENCIA_INVITACION * 24 * 60 * 60 * 1000),
      },
      { transaction: t },
    );

    return toPublic(invitacion);
  });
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

/** Busca una invitación usable por código, o explica por qué no sirve. */
async function buscarInvitacionVigente(codigo: string, t?: Transaction) {
  const invitacion = await HouseholdInvitation.findOne({
    where: { codigo: codigo.trim().toUpperCase() },
    transaction: t,
    ...(t ? { lock: t.LOCK.UPDATE } : {}),
  });

  if (!invitacion || invitacion.estado !== 'pendiente') {
    throw AppError.badRequest('El código no es válido');
  }
  if (invitacion.vencida) throw AppError.badRequest('El código ya venció');

  return invitacion;
}

/**
 * Datos del hogar para mostrar ANTES de aceptar (`modal-invitacion-recibida`).
 *
 * No cambia nada: es solo para que la persona sepa a dónde está entrando y
 * quién la invitó antes de decidir.
 */
export async function previewInvitation(userId: number, codigo: string) {
  const invitacion = await buscarInvitacionVigente(codigo);

  const [hogar, invitadoPor, usuario] = await Promise.all([
    getWithMembers(invitacion.householdId),
    User.findByPk(invitacion.invitedByUserId, { attributes: ['id', 'nombre', 'apellido'] }),
    User.findByPk(userId),
  ]);

  if (usuario?.householdId === invitacion.householdId) {
    throw AppError.badRequest('Ya formás parte de ese hogar');
  }

  // Lo que la persona deja atrás si acepta. Se avisa en la pantalla: el hogar
  // anterior no se borra, pero deja de estar a mano.
  const dejaAtras = usuario ? await resumirHogar(usuario.householdId) : null;

  return {
    codigo: invitacion.codigo,
    invitadoPor: invitadoPor
      ? [invitadoPor.nombre, invitadoPor.apellido].filter(Boolean).join(' ')
      : 'Alguien',
    hogar: {
      id: hogar.id,
      nombre: hogar.nombre,
      miembros: (hogar.members ?? []).map((m) => ({
        id: m.id,
        nombre: m.nombre,
        apellido: m.apellido ?? null,
      })),
    },
    dejaAtras,
  };
}

/** Cuánto hay en un hogar, para avisar antes de abandonarlo. */
async function resumirHogar(householdId: number) {
  const [productos, miembros] = await Promise.all([
    Product.count({ where: { householdId } }),
    User.count({ where: { householdId } }),
  ]);

  return {
    productos,
    /** Si es la última persona, el hogar queda sin nadie. */
    quedaVacio: miembros <= 1,
  };
}

/** Rechaza una invitación: la cancela sin unirse. */
export async function rejectInvitation(codigo: string) {
  const invitacion = await buscarInvitacionVigente(codigo);
  await invitacion.update({ estado: 'rechazada' });
  return { rechazada: true };
}

/**
 * Une al usuario autenticado al hogar de la invitación.
 *
 * El canje entero corre adentro de una transacción con la invitación
 * **bloqueada**, y el UPDATE exige que siga en `pendiente`. Así, si dos
 * personas mandan el mismo código a la vez, la segunda encuentra la fila ya
 * aceptada y falla limpio en vez de entrar también.
 *
 * OJO: quien acepta deja su hogar anterior. Si era la única persona, ese hogar
 * queda sin miembros pero con su despensa: no se borra nada para no hacer
 * desaparecer datos sin aviso (la pantalla lo advierte antes de aceptar).
 */
export async function acceptInvitation(userId: number, codigo: string) {
  const householdId = await sequelize.transaction(async (t) => {
    const invitacion = await buscarInvitacionVigente(codigo, t);

    const user = await User.findByPk(userId, { transaction: t });
    if (!user) throw AppError.unauthorized('Usuario no encontrado');
    if (user.householdId === invitacion.householdId) {
      throw AppError.badRequest('Ya formás parte de ese hogar');
    }

    // Condicional a propósito: si otra transacción la aceptó primero, esto
    // afecta 0 filas y cortamos antes de mover a nadie.
    const [filas] = await HouseholdInvitation.update(
      { estado: 'aceptada' },
      { where: { id: invitacion.id, estado: 'pendiente' }, transaction: t },
    );
    if (filas === 0) throw AppError.badRequest('El código no es válido');

    await user.update(
      {
        householdId: invitacion.householdId,
        rolHogar: 'member',
        // Se recuerda de dónde vino para poder devolverle SU despensa si algún
        // día sale del hogar familiar.
        householdOrigenId: user.householdId,
      },
      { transaction: t },
    );

    return invitacion.householdId;
  });

  // Fuera de la transacción a propósito: `getWithMembers` abre su propia
  // conexión del pool, así que adentro no vería los cambios sin commitear y
  // devolvería el hogar sin el miembro recién agregado.
  return getWithMembers(householdId);
}

/**
 * Saca a alguien del hogar (el `user-x` del diseño).
 *
 * No lo deja sin hogar: se le crea uno propio y vacío. `household_id` es NOT
 * NULL y, sobre todo, una persona expulsada tiene que poder seguir usando la
 * app con su cuenta.
 */
export async function removeMember(householdId: number, actorId: number, memberId: number) {
  const actor = await User.findByPk(actorId);
  if (actor?.rolHogar !== 'owner') {
    throw AppError.forbidden('Solo quien administra el hogar puede sacar miembros');
  }
  if (actorId === memberId) {
    throw AppError.badRequest('No podés sacarte a vos misma del hogar');
  }

  const miembro = await User.findOne({ where: { id: memberId, householdId } });
  if (!miembro) throw AppError.notFound('Esa persona no está en el hogar');

  await sequelize.transaction(async (t) => {
    const destino = await hogarDeVuelta(miembro, t);

    await miembro.update(
      { householdId: destino, rolHogar: 'owner', householdOrigenId: null },
      { transaction: t },
    );

    // Las invitaciones que tenía pendientes en el hogar viejo pierden sentido.
    await HouseholdInvitation.update(
      { estado: 'cancelada' },
      {
        where: { householdId, email: miembro.email, estado: 'pendiente' },
        transaction: t,
      },
    );
  });

  return getWithMembers(householdId);
}

/**
 * A qué hogar vuelve alguien que sale del hogar familiar.
 *
 * Vuelve al suyo, el que tenía antes de aceptar la invitación, con la despensa
 * tal como la había dejado. Recién si ese hogar ya no existe se le crea uno
 * nuevo: `household_id` es NOT NULL y tiene que poder seguir usando la app.
 */
async function hogarDeVuelta(miembro: User, t: Transaction): Promise<number> {
  if (miembro.householdOrigenId) {
    const original = await Household.findByPk(miembro.householdOrigenId, { transaction: t });
    if (original) return original.id;
  }

  const nuevo = await Household.create(
    { nombre: `Casa de ${miembro.nombre}` },
    { transaction: t },
  );
  await Location.bulkCreate(
    UBICACIONES_POR_DEFECTO.map((u, i) => ({ householdId: nuevo.id, ...u, orden: i })),
    { transaction: t },
  );

  return nuevo.id;
}

/**
 * Salir del hogar por decisión propia. Devuelve a la persona a su hogar de
 * origen, igual que si la sacaran.
 *
 * Quien administra no puede irse mientras quede gente: el hogar quedaría sin
 * nadie que pueda invitar ni sacar miembros. Primero tiene que vaciarlo.
 */
export async function leaveHousehold(userId: number) {
  const user = await User.findByPk(userId);
  if (!user) throw AppError.unauthorized('Usuario no encontrado');

  const cuantos = await User.count({ where: { householdId: user.householdId } });
  if (cuantos <= 1) {
    throw AppError.badRequest('Ya estás en tu propio hogar');
  }
  if (user.rolHogar === 'owner') {
    throw AppError.badRequest(
      'Administrás este hogar: sacá al resto de los miembros antes de salir',
    );
  }

  await sequelize.transaction(async (t) => {
    const destino = await hogarDeVuelta(user, t);
    await user.update(
      { householdId: destino, rolHogar: 'owner', householdOrigenId: null },
      { transaction: t },
    );
  });

  return getWithMembers(user.householdId);
}

/** Invitaciones vigentes dirigidas al email de esta persona. */
export async function myInvitations(userId: number) {
  const user = await User.findByPk(userId);
  if (!user) throw AppError.unauthorized('Usuario no encontrado');

  const invitaciones = await HouseholdInvitation.findAll({
    where: {
      email: user.email,
      estado: 'pendiente',
      expiraEn: { [Op.gt]: new Date() },
      householdId: { [Op.ne]: user.householdId },
    },
    order: [['createdAt', 'DESC']],
  });

  return invitaciones.map(toPublic);
}
