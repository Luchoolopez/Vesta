import { beforeEach, afterAll, describe, it, expect, vi } from 'vitest';
import { sequelize, User, Household, Location } from '../../models/index.js';
import { AppError } from '../../utils/app.error.js';
import type { PerfilGoogle } from '../google.service.js';

// La verificación real habla con Google: acá se reemplaza por un perfil fijo
// que cada test ajusta. El "token" es el googleId, para poder elegir cuenta.
const perfiles = new Map<string, PerfilGoogle>();
vi.mock('../google.service.js', () => ({
  verificarIdToken: vi.fn(async (idToken: string) => {
    const perfil = perfiles.get(idToken);
    if (!perfil) throw AppError.unauthorized('No pudimos verificar tu cuenta de Google');
    return perfil;
  }),
}));

const auth = await import('../auth.service.js');

function perfil(googleId: string, email: string, extra: Partial<PerfilGoogle> = {}) {
  const p: PerfilGoogle = {
    googleId,
    email,
    nombre: 'Sofía',
    apellido: 'Pérez',
    avatarUrl: 'https://lh3.googleusercontent.com/foto',
    ...extra,
  };
  perfiles.set(`token-${googleId}`, p);
  return `token-${googleId}`;
}

beforeEach(async () => {
  perfiles.clear();
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('loginConGoogle — cuenta nueva', () => {
  it('crea la cuenta con su hogar, ubicaciones y sin contraseña', async () => {
    const token = perfil('g-1', 'sofia@gmail.com');
    const r = await auth.loginConGoogle(token);

    expect(r.nuevo).toBe(true);
    expect(r.accessToken).toBeTruthy();
    expect(r.user).toMatchObject({
      email: 'sofia@gmail.com',
      nombre: 'Sofía',
      apellido: 'Pérez',
      rolHogar: 'owner',
      tienePassword: false,
    });
    expect(r.user.politicaAceptadaEn).not.toBeNull();

    const user = await User.findByPk(r.user.id);
    expect(user?.googleId).toBe('g-1');
    expect(user?.passwordHash).toBeNull();
    expect(await Household.count()).toBe(1);
    expect(await Location.count({ where: { householdId: r.user.householdId } })).toBe(6);
  });

  it('la segunda vez entra a la misma cuenta', async () => {
    const token = perfil('g-1', 'sofia@gmail.com');
    const primera = await auth.loginConGoogle(token);
    const segunda = await auth.loginConGoogle(token);

    expect(segunda.nuevo).toBe(false);
    expect(segunda.user.id).toBe(primera.user.id);
    expect(await User.count()).toBe(1);
  });

  it('reconoce la cuenta por google_id aunque haya cambiado el email', async () => {
    const r = await auth.loginConGoogle(perfil('g-1', 'sofia@gmail.com'));
    await auth.updateMe(r.user.id, { email: 'sofi@otro.com' });

    const otraVez = await auth.loginConGoogle('token-g-1');
    expect(otraVez.user.id).toBe(r.user.id);
    expect(otraVez.user.email).toBe('sofi@otro.com');
  });
});

describe('loginConGoogle — cuenta existente por email', () => {
  it('vincula la cuenta, anula la contraseña y corta la sesión anterior', async () => {
    const registro = await auth.register({
      nombre: 'Sofía',
      email: 'sofia@gmail.com',
      password: 'secreto123',
    });

    // Los JWT llevan `iat` en segundos: firmados en el mismo segundo saldrían
    // idénticos y el refresh viejo "seguiría valiendo" solo por coincidencia.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 2000);
    const r = await auth.loginConGoogle(perfil('g-1', 'sofia@gmail.com'));
    vi.useRealTimers();
    expect(r.nuevo).toBe(false);
    expect(r.user.id).toBe(registro.user.id);
    expect(r.user.tienePassword).toBe(false);

    // Quien hubiera registrado el email antes queda afuera: ni la contraseña
    // ni su refresh token sirven más.
    await expect(
      auth.login({ email: 'sofia@gmail.com', password: 'secreto123' }),
    ).rejects.toThrow(/Credenciales inválidas/);
    await expect(auth.refresh(registro.refreshToken)).rejects.toThrow(/Sesión no válida/);
  });

  it('no pisa una cuenta ya atada a otro Google', async () => {
    await auth.loginConGoogle(perfil('g-1', 'sofia@gmail.com'));
    await expect(auth.loginConGoogle(perfil('g-2', 'sofia@gmail.com'))).rejects.toThrow(
      /otra cuenta de Google/,
    );
  });

  it('no pisa el avatar que la persona ya tenía', async () => {
    const registro = await auth.register({
      nombre: 'Sofía',
      email: 'sofia@gmail.com',
      password: 'secreto123',
    });
    await User.update({ avatarUrl: 'https://mia.png' }, { where: { id: registro.user.id } });

    const r = await auth.loginConGoogle(perfil('g-1', 'sofia@gmail.com'));
    expect(r.user.avatarUrl).toBe('https://mia.png');
  });
});

describe('cuentas de Google sin contraseña', () => {
  it('el login por contraseña falla sin romper', async () => {
    await auth.loginConGoogle(perfil('g-1', 'sofia@gmail.com'));
    await expect(auth.login({ email: 'sofia@gmail.com', password: 'loquesea1' })).rejects.toThrow(
      /Credenciales inválidas/,
    );
  });

  it('borrar la cuenta pide confirmar con la misma cuenta de Google', async () => {
    const r = await auth.loginConGoogle(perfil('g-1', 'sofia@gmail.com'));

    await expect(auth.deleteAccount(r.user.id, { password: 'loquesea1' })).rejects.toThrow(
      /Confirmá con tu cuenta de Google/,
    );
    await expect(
      auth.deleteAccount(r.user.id, { googleIdToken: perfil('g-2', 'otra@gmail.com') }),
    ).rejects.toThrow(/no es la cuenta de Google/);
    expect(await User.findByPk(r.user.id)).not.toBeNull();

    const resultado = await auth.deleteAccount(r.user.id, { googleIdToken: 'token-g-1' });
    expect(resultado.hogarBorrado).toBe(true);
    expect(await User.findByPk(r.user.id)).toBeNull();
  });
});
