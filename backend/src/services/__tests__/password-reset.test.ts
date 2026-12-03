import { beforeEach, afterAll, describe, it, expect, vi } from 'vitest';
import { sequelize, PasswordResetToken, User } from '../../models/index.js';
import * as auth from '../auth.service.js';
import * as mail from '../mail.service.js';
import { comparePassword } from '../../utils/password.handle.js';

let userId: number;

/** Intercepta el mail y devuelve el código que se le mandó a la persona. */
function capturarCodigo() {
  const enviado = vi.spyOn(mail, 'enviarMail').mockResolvedValue(true);
  return () => {
    const texto = enviado.mock.calls.at(-1)?.[0].texto ?? '';
    return /^\s{4}([A-Z0-9]+)$/m.exec(texto)?.[1] ?? '';
  };
}

beforeEach(async () => {
  await sequelize.sync({ force: true });
  vi.restoreAllMocks();

  const { user } = await auth.register({
    nombre: 'Sofía',
    email: 'sofia@vesta.dev',
    password: 'secreto123',
  });
  userId = user.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('requestPasswordReset', () => {
  it('manda un código y lo guarda hasheado', async () => {
    const leerCodigo = capturarCodigo();

    await auth.requestPasswordReset('sofia@vesta.dev');
    const codigo = leerCodigo();

    expect(codigo).toHaveLength(6);

    const token = await PasswordResetToken.findOne({ where: { userId } });
    expect(token).not.toBeNull();
    // Lo que está en la base no puede servir para entrar.
    expect(token?.tokenHash).not.toContain(codigo);
    expect(token?.tokenHash).toHaveLength(64);
  });

  it('no falla ni crea nada si el email no existe', async () => {
    const enviado = vi.spyOn(mail, 'enviarMail').mockResolvedValue(true);

    await expect(auth.requestPasswordReset('nadie@vesta.dev')).resolves.toBeUndefined();

    expect(enviado).not.toHaveBeenCalled();
    expect(await PasswordResetToken.count()).toBe(0);
  });

  it('pedirlo de nuevo invalida el código anterior', async () => {
    const leerCodigo = capturarCodigo();

    await auth.requestPasswordReset('sofia@vesta.dev');
    const primero = leerCodigo();
    await auth.requestPasswordReset('sofia@vesta.dev');
    const segundo = leerCodigo();

    expect(segundo).not.toBe(primero);
    await expect(
      auth.resetPassword({ codigo: primero, password: 'nuevaClave123' }),
    ).rejects.toThrow(/no es válido/);
  });
});

describe('resetPassword', () => {
  it('cambia la contraseña con el código correcto', async () => {
    const leerCodigo = capturarCodigo();
    await auth.requestPasswordReset('sofia@vesta.dev');

    await auth.resetPassword({ codigo: leerCodigo(), password: 'nuevaClave123' });

    const user = await User.findByPk(userId);
    expect(await comparePassword('nuevaClave123', user!.passwordHash!)).toBe(true);
    expect(await comparePassword('secreto123', user!.passwordHash!)).toBe(false);
  });

  it('acepta el código en minúsculas y con espacios', async () => {
    const leerCodigo = capturarCodigo();
    await auth.requestPasswordReset('sofia@vesta.dev');
    const codigo = leerCodigo();

    await expect(
      auth.resetPassword({ codigo: ` ${codigo.toLowerCase()} `, password: 'nuevaClave123' }),
    ).resolves.toBeUndefined();
  });

  it('cierra la sesión que estaba abierta con la contraseña vieja', async () => {
    // Si alguien entró con la contraseña filtrada, recuperar la cuenta tiene
    // que dejarlo afuera: si no, cambiarla no sirve de nada.
    await auth.login({ email: 'sofia@vesta.dev', password: 'secreto123' });
    expect((await User.findByPk(userId))?.refreshToken).not.toBeNull();

    const leerCodigo = capturarCodigo();
    await auth.requestPasswordReset('sofia@vesta.dev');
    await auth.resetPassword({ codigo: leerCodigo(), password: 'nuevaClave123' });

    expect((await User.findByPk(userId))?.refreshToken).toBeNull();
  });

  it('el código sirve una sola vez', async () => {
    const leerCodigo = capturarCodigo();
    await auth.requestPasswordReset('sofia@vesta.dev');
    const codigo = leerCodigo();

    await auth.resetPassword({ codigo, password: 'nuevaClave123' });

    await expect(auth.resetPassword({ codigo, password: 'otraMas456' })).rejects.toThrow(
      /no es válido/,
    );
  });

  it('rechaza un código vencido', async () => {
    const leerCodigo = capturarCodigo();
    await auth.requestPasswordReset('sofia@vesta.dev');
    const codigo = leerCodigo();

    await PasswordResetToken.update(
      { expiraEn: new Date(Date.now() - 1000) },
      { where: { userId } },
    );

    await expect(auth.resetPassword({ codigo, password: 'nuevaClave123' })).rejects.toThrow(
      /venció/,
    );
  });

  it('rechaza un código inventado', async () => {
    await expect(
      auth.resetPassword({ codigo: 'NOEXIST', password: 'nuevaClave123' }),
    ).rejects.toThrow(/no es válido/);
  });

  it('sigue andando aunque el mail no se pueda enviar', async () => {
    // Con el plan gratuito de Resend, mandarle a otra casilla devuelve error.
    // El código igual tiene que quedar creado y ser usable.
    vi.spyOn(mail, 'enviarMail').mockResolvedValue(false);

    await expect(auth.requestPasswordReset('sofia@vesta.dev')).resolves.toBeUndefined();
    expect(await PasswordResetToken.count({ where: { userId } })).toBe(1);
  });
});
