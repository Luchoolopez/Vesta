import { createHash, randomBytes } from 'node:crypto';
import { Op } from 'sequelize';
import { sequelize, Household, User, Location, PasswordResetToken } from '../models/index.js';
import { MINUTOS_VIGENCIA_RESET } from '../models/PasswordResetToken.model.js';
import { enviarMail } from './mail.service.js';
import { verificarIdToken } from './google.service.js';
import { hashPassword, comparePassword } from '../utils/password.handle.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.handle.js';
import { AppError } from '../utils/app.error.js';
import type {
  LoginInput,
  RegisterInput,
  UpdateMeInput,
  ResetPasswordInput,
  DeleteAccountInput,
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
  /** false en cuentas de Google sin contraseña (para pedir otra confirmación). */
  tienePassword: boolean;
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
    tienePassword: !!user.passwordHash,
  };
}

function issueTokens(user: User) {
  const payload = { sub: user.id, householdId: user.householdId };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

interface DatosCuentaNueva {
  email: string;
  nombre: string;
  apellido?: string | null;
  avatarUrl?: string | null;
  passwordHash?: string | null;
  googleId?: string | null;
  householdName?: string;
}

/**
 * Crea el usuario con su hogar personal (owner) y las ubicaciones por defecto,
 * en una transacción, y le abre la sesión. Lo comparten el registro por email
 * y el alta con Google.
 */
function crearCuentaConHogar(datos: DatosCuentaNueva) {
  return sequelize.transaction(async (t) => {
    const household = await Household.create(
      { nombre: datos.householdName ?? `Casa de ${datos.nombre}` },
      { transaction: t },
    );

    const user = await User.create(
      {
        householdId: household.id,
        email: datos.email,
        passwordHash: datos.passwordHash ?? null,
        googleId: datos.googleId ?? null,
        nombre: datos.nombre,
        apellido: datos.apellido ?? null,
        avatarUrl: datos.avatarUrl ?? null,
        rolHogar: 'owner',
        // La app no deja crear la cuenta sin aceptarla; se sella acá para tener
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

/** Registro: crea el usuario y su hogar personal (owner) en una transacción. */
export async function register(input: RegisterInput) {
  const existing = await User.findOne({ where: { email: input.email } });
  if (existing) throw AppError.badRequest('Ese email ya está registrado');

  return crearCuentaConHogar({
    email: input.email,
    nombre: input.nombre,
    passwordHash: await hashPassword(input.password),
    householdName: input.householdName,
  });
}

/**
 * Login con Google a partir del ID token que obtuvo la app.
 *
 * 1. Si ya hay una cuenta vinculada a ese Google (`google_id`), entra ahí,
 *    aunque el email de Vesta haya cambiado desde entonces.
 * 2. Si no, pero hay una cuenta con el mismo email, se vincula: Google ya
 *    verificó que el email es de esta persona, así que es la misma que se
 *    registró con contraseña.
 * 3. Si no hay ninguna, se crea la cuenta con su hogar (`nuevo: true`).
 */
export async function loginConGoogle(idToken: string) {
  const perfil = await verificarIdToken(idToken);

  let user =
    (await User.findOne({ where: { googleId: perfil.googleId } })) ??
    (await User.findOne({ where: { email: perfil.email } }));

  if (!user) {
    const creada = await crearCuentaConHogar({
      email: perfil.email,
      nombre: perfil.nombre,
      apellido: perfil.apellido,
      avatarUrl: perfil.avatarUrl,
      googleId: perfil.googleId,
    });
    return { ...creada, nuevo: true };
  }

  if (user.googleId && user.googleId !== perfil.googleId) {
    // El email coincide pero la cuenta ya está atada a OTRO Google: no se pisa.
    throw AppError.unauthorized('Ese email ya está vinculado a otra cuenta de Google');
  }

  if (!user.googleId) {
    user.googleId = perfil.googleId;
    // El registro por email nunca verificó que el email fuera de quien lo
    // cargó; Google sí. Si alguien registró este email antes que su dueño
    // ("pre-secuestro" de cuenta), su contraseña le seguiría dando acceso a la
    // cuenta en la que ahora entra el dueño real. Por eso se anula: el dueño
    // puede volver a definirla con "Olvidé mi contraseña" (le llega el código
    // a su mail). Su refresh token también muere: abajo se rota.
    user.passwordHash = null;
  }
  // Completa la foto si no tenía; nunca pisa lo que la persona cargó a mano.
  if (!user.avatarUrl && perfil.avatarUrl) user.avatarUrl = perfil.avatarUrl;

  const tokens = issueTokens(user);
  user.refreshToken = hashToken(tokens.refreshToken);
  await user.save();

  return { user: toPublic(user), ...tokens, nuevo: false };
}

/** Login por email + password. */
export async function login(input: LoginInput) {
  const user = await User.findOne({ where: { email: input.email } });
  // Mismo mensaje ante usuario inexistente o password mala (no filtrar info).
  if (!user) throw AppError.unauthorized('Credenciales inválidas');

  // Cuenta creada con Google y sin contraseña: no hay nada contra qué comparar.
  const ok = user.passwordHash ? await comparePassword(input.password, user.passwordHash) : false;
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
 * Pide confirmar la identidad de nuevo: es irreversible y no puede pasar por
 * tocar un botón sin querer. Con la contraseña si la cuenta tiene una; si es
 * de Google sin contraseña, volviendo a entrar con esa misma cuenta de Google.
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
export async function deleteAccount(
  userId: number,
  confirmacion: DeleteAccountInput,
): Promise<ResultadoBorrado> {
  const user = await User.findByPk(userId);
  if (!user) throw AppError.unauthorized('Usuario no encontrado');

  if (user.passwordHash) {
    const ok = confirmacion.password
      ? await comparePassword(confirmacion.password, user.passwordHash)
      : false;
    if (!ok) throw AppError.unauthorized('La contraseña no es correcta');
  } else {
    if (!confirmacion.googleIdToken) {
      throw AppError.unauthorized('Confirmá con tu cuenta de Google');
    }
    const perfil = await verificarIdToken(confirmacion.googleIdToken);
    if (perfil.googleId !== user.googleId) {
      throw AppError.unauthorized('Esa no es la cuenta de Google con la que entraste');
    }
  }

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
