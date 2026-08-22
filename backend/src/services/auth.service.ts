import { sequelize, Household, User, Location } from '../models/index.js';
import { hashPassword, comparePassword } from '../utils/password.handle.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.handle.js';
import { AppError } from '../utils/app.error.js';
import type { LoginInput, RegisterInput, UpdateMeInput } from '../validations/auth.validation.js';

/** Ubicaciones con las que arranca todo hogar nuevo (las del diseño). */
const UBICACIONES_POR_DEFECTO = [
  { nombre: 'Heladera', icono: 'fridge' },
  { nombre: 'Almacén', icono: 'pantry' },
  { nombre: 'Freezer', icono: 'freezer' },
  { nombre: 'Frutas y Verduras', icono: 'produce' },
  { nombre: 'Especias', icono: 'spices' },
  { nombre: 'Otros', icono: 'other' },
] as const;

interface PublicUser {
  id: number;
  nombre: string;
  apellido: string | null;
  telefono: string | null;
  avatarUrl: string | null;
  email: string;
  politicaAceptadaEn: Date | null;
  householdId: number;
  rolHogar: string;
}

function toPublic(user: User): PublicUser {
  return {
    id: user.id,
    nombre: user.nombre,
    apellido: user.apellido ?? null,
    telefono: user.telefono ?? null,
    avatarUrl: user.avatarUrl ?? null,
    email: user.email,
    politicaAceptadaEn: user.politicaAceptadaEn ?? null,
    householdId: user.householdId,
    rolHogar: user.rolHogar,
  };
}

function issueTokens(user: User) {
  const payload = { sub: user.id, householdId: user.householdId };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

/** Registro: crea el usuario y su hogar personal (owner) en una transacción. */
export async function register(input: RegisterInput) {
  const existing = await User.findOne({ where: { email: input.email } });
  if (existing) throw AppError.badRequest('Ese email ya está registrado');

  return sequelize.transaction(async (t) => {
    const household = await Household.create(
      { nombre: input.householdName ?? `Casa de ${input.nombre}` },
      { transaction: t },
    );

    const passwordHash = await hashPassword(input.password);
    const user = await User.create(
      {
        householdId: household.id,
        email: input.email,
        passwordHash,
        nombre: input.nombre,
        rolHogar: 'owner',
        // La app no deja registrarse sin aceptarla; se sella acá para tener
        // constancia del consentimiento del lado del servidor.
        politicaAceptadaEn: new Date(),
      },
      { transaction: t },
    );

    // Ubicaciones por defecto para que la despensa no arranque vacía.
    await Location.bulkCreate(
      UBICACIONES_POR_DEFECTO.map((u, i) => ({ householdId: household.id, ...u, orden: i })),
      { transaction: t },
    );

    const tokens = issueTokens(user);
    user.refreshToken = tokens.refreshToken;
    await user.save({ transaction: t });

    return { user: toPublic(user), ...tokens };
  });
}

/** Login por email + password. */
export async function login(input: LoginInput) {
  const user = await User.findOne({ where: { email: input.email } });
  // Mismo mensaje ante usuario inexistente o password mala (no filtrar info).
  if (!user) throw AppError.unauthorized('Credenciales inválidas');

  const ok = await comparePassword(input.password, user.passwordHash);
  if (!ok) throw AppError.unauthorized('Credenciales inválidas');

  const tokens = issueTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  return { user: toPublic(user), ...tokens };
}

/** Rota los tokens a partir de un refresh token válido y vigente. */
export async function refresh(refreshToken: string) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw AppError.unauthorized('Refresh token inválido o expirado');
  }

  const user = await User.findByPk(payload.sub);
  if (!user || user.refreshToken !== refreshToken) {
    throw AppError.unauthorized('Sesión no válida, iniciá sesión de nuevo');
  }

  const tokens = issueTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  return { user: toPublic(user), ...tokens };
}

/** Actualiza los datos personales del usuario. */
export async function updateMe(userId: number, input: UpdateMeInput) {
  const user = await User.findByPk(userId);
  if (!user) throw AppError.unauthorized('Usuario no encontrado');

  if (input.email && input.email !== user.email) {
    const enUso = await User.findOne({ where: { email: input.email } });
    if (enUso) throw AppError.badRequest('Ese email ya está registrado');
  }

  await user.update(input);
  return toPublic(user);
}

/** Datos del usuario autenticado (para restaurar la sesión en la app). */
export async function me(userId: number) {
  const user = await User.findByPk(userId);
  if (!user) throw AppError.unauthorized('Usuario no encontrado');
  return toPublic(user);
}
