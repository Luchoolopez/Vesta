import { createHash, randomBytes } from 'node:crypto';
import { Op } from 'sequelize';
import { sequelize, Household, User, Location, PasswordResetToken } from '../models/index.js';
import { MINUTOS_VIGENCIA_RESET } from '../models/PasswordResetToken.model.js';
import { enviarMail } from './mail.service.js';
import { hashPassword, comparePassword } from '../utils/password.handle.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.handle.js';
import { AppError } from '../utils/app.error.js';
import type {
  LoginInput,
  RegisterInput,
  UpdateMeInput,
  ResetPasswordInput,
} from '../validations/auth.validation.js';

/** Ubicaciones con las que arranca todo hogar nuevo (las del diseño). */
export const UBICACIONES_POR_DEFECTO = [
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
    user.refreshToken = hashToken(tokens.refreshToken);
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
  user.refreshToken = hashToken(tokens.refreshToken);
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
  if (!user || user.refreshToken !== hashToken(refreshToken)) {
    throw AppError.unauthorized('Sesión no válida, iniciá sesión de nuevo');
  }

  const tokens = issueTokens(user);
  user.refreshToken = hashToken(tokens.refreshToken);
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

/** Alfabeto sin caracteres ambiguos (0/O, 1/I/L): el código se dicta y se tipea. */
const ALFABETO_CODIGO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generarCodigo(): string {
  const bytes = randomBytes(6);
  return [...bytes].map((b) => ALFABETO_CODIGO[b % ALFABETO_CODIGO.length]).join('');
}

/** El código viaja por mail; en la base solo queda su hash. */
function hashCodigo(codigo: string): string {
  return createHash('sha256').update(codigo.trim().toUpperCase()).digest('hex');
}

/**
 * El refresh token se guarda hasheado, igual que el código de reset: si se
 * filtra la base (dump sin cifrar, backup expuesto), lo que se lleva no sirve
 * para armar una sesión.
 */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Arranca la recuperación de contraseña.
 *
 * Devuelve siempre lo mismo exista o no la cuenta. Si contestara distinto,
 * cualquiera podría averiguar qué direcciones están registradas probando de a
 * una: por eso el "no encontrado" es silencioso.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await User.findOne({ where: { email } });
  if (!user) return;

  // Los pedidos anteriores dejan de servir: solo vale el último.
  await PasswordResetToken.update(
    { usadoEn: new Date() },
    { where: { userId: user.id, usadoEn: null } },
  );

  const codigo = generarCodigo();
  await PasswordResetToken.create({
    userId: user.id,
    tokenHash: hashCodigo(codigo),
    expiraEn: new Date(Date.now() + MINUTOS_VIGENCIA_RESET * 60 * 1000),
  });

  await enviarMail(mailDeRecuperacion(user.nombre, user.email, codigo));
}

/**
 * Cambia la contraseña usando el código.
 *
 * Al terminar invalida el refresh token: si alguien había entrado con la
 * contraseña vieja, cambiarla lo tiene que dejar afuera. Sin esto, recuperar la
 * cuenta no serviría de nada frente a quien ya estaba adentro.
 */
export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const token = await PasswordResetToken.findOne({
    where: { tokenHash: hashCodigo(input.codigo) },
  });

  // Mismo mensaje para código inexistente, usado o vencido: no vale la pena
  // decirle a quien está probando cuál de las tres cosas pasó.
  if (!token || token.usadoEn || token.vencido) {
    throw AppError.badRequest('El código no es válido o ya venció');
  }

  const user = await User.findByPk(token.userId);
  if (!user) throw AppError.badRequest('El código no es válido o ya venció');

  await sequelize.transaction(async (t) => {
    await user.update(
      { passwordHash: await hashPassword(input.password), refreshToken: null },
      { transaction: t },
    );
    await token.update({ usadoEn: new Date() }, { transaction: t });
  });
}

/** Armado del mail. Se manda en HTML y en texto plano por si el cliente no renderiza. */
function mailDeRecuperacion(nombre: string, email: string, codigo: string) {
  const texto = [
    `Hola ${nombre},`,
    '',
    'Pediste restablecer tu contraseña de Vesta. Tu código es:',
    '',
    `    ${codigo}`,
    '',
    `Vence en ${MINUTOS_VIGENCIA_RESET} minutos y se usa una sola vez.`,
    '',
    'Si no fuiste vos, ignorá este mensaje: tu contraseña sigue igual.',
    '',
    '— Vesta',
  ].join('\n');

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;color:#111827">
      <div style="width:56px;height:56px;border-radius:12px;background:#556e5d;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;margin-bottom:24px">Vesta</div>
      <h1 style="font-size:22px;margin:0 0 12px">Restablecer tu contraseña</h1>
      <p style="color:#4b5563;line-height:1.6;margin:0 0 24px">Hola ${nombre}, pediste restablecer tu contraseña. Ingresá este código en la app:</p>
      <div style="background:#edf2ee;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px">
        <span style="font-size:32px;font-weight:700;letter-spacing:6px;color:#556e5d">${codigo}</span>
      </div>
      <p style="color:#6b7280;font-size:14px;line-height:1.6;margin:0 0 8px">Vence en ${MINUTOS_VIGENCIA_RESET} minutos y se usa una sola vez.</p>
      <p style="color:#6b7280;font-size:14px;line-height:1.6;margin:0">Si no fuiste vos, ignorá este mensaje: tu contraseña sigue igual.</p>
    </div>
  `;

  return { para: email, asunto: `${codigo} es tu código de Vesta`, html, texto };
}

export interface ResultadoBorrado {
  /** Si además se borró el hogar (era la única persona). */
  hogarBorrado: boolean;
  /** A quién quedó a cargo del hogar, si hubo que traspasarlo. */
  nuevoAdministrador: string | null;
}

/**
 * Borra la cuenta y todo lo que cuelga de ella.
 *
 * Pide la contraseña de nuevo: es irreversible y no puede pasar por tocar un
 * botón sin querer.
 *
 * Qué pasa con el hogar:
 *  - Si era la única persona, se borra el hogar entero (la despensa, las listas
 *    y las recetas se van en cascada). No tendría sentido dejarlos sin dueño.
 *  - Si quedan otras y la que se va administraba, el rol pasa a la persona más
 *    antigua: si no, el hogar quedaría sin nadie que pueda invitar ni sacar
 *    miembros.
 *
 * El historial de movimientos NO se borra: `activity_logs.user_id` queda en NULL
 * pero conserva el nombre, así el resto del hogar no pierde el registro de lo
 * que pasó con su despensa.
 */
export async function deleteAccount(userId: number, password: string): Promise<ResultadoBorrado> {
  const user = await User.findByPk(userId);
  if (!user) throw AppError.unauthorized('Usuario no encontrado');

  const ok = await comparePassword(password, user.passwordHash);
  if (!ok) throw AppError.unauthorized('La contraseña no es correcta');

  return sequelize.transaction(async (t) => {
    const householdId = user.householdId;

    const otros = await User.findAll({
      where: { householdId, id: { [Op.ne]: userId } },
      order: [['createdAt', 'ASC']],
      transaction: t,
    });

    let nuevoAdministrador: string | null = null;

    if (otros.length > 0 && user.rolHogar === 'owner') {
      const heredero = otros[0];
      await heredero.update({ rolHogar: 'owner' }, { transaction: t });
      nuevoAdministrador = heredero.nombre;
    }

    await user.destroy({ transaction: t });

    // Sin gente adentro, el hogar y su despensa no le sirven a nadie.
    if (otros.length === 0) {
      await Household.destroy({ where: { id: householdId }, transaction: t });
      return { hogarBorrado: true, nuevoAdministrador: null };
    }

    return { hogarBorrado: false, nuevoAdministrador };
  });
}
