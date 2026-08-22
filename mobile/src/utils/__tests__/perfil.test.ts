import { calcularCambiosPerfil, iniciales } from '../perfil';

const usuario = { nombre: 'Sofía', apellido: 'Martínez', email: 'sofia@vesta.dev' };

describe('calcularCambiosPerfil', () => {
  it('no manda nada si no se tocó nada', () => {
    expect(
      calcularCambiosPerfil(usuario, {
        nombre: 'Sofía',
        apellido: 'Martínez',
        email: 'sofia@vesta.dev',
      }),
    ).toEqual({});
  });

  it('manda solo el campo que cambió', () => {
    expect(
      calcularCambiosPerfil(usuario, {
        nombre: 'Sofi',
        apellido: 'Martínez',
        email: 'sofia@vesta.dev',
      }),
    ).toEqual({ nombre: 'Sofi' });
  });

  it('ignora los espacios de más', () => {
    expect(
      calcularCambiosPerfil(usuario, {
        nombre: '  Sofía  ',
        apellido: 'Martínez',
        email: 'sofia@vesta.dev',
      }),
    ).toEqual({});
  });

  it('normaliza el email a minúsculas antes de comparar', () => {
    // El backend guarda en minúsculas: escribirlo con mayúsculas no es un cambio.
    expect(
      calcularCambiosPerfil(usuario, {
        nombre: 'Sofía',
        apellido: 'Martínez',
        email: 'SOFIA@VESTA.DEV',
      }),
    ).toEqual({});
  });

  it('vaciar el apellido se manda como null', () => {
    expect(
      calcularCambiosPerfil(usuario, {
        nombre: 'Sofía',
        apellido: '   ',
        email: 'sofia@vesta.dev',
      }),
    ).toEqual({ apellido: null });
  });

  it('no marca cambio cuando el apellido ya estaba vacío', () => {
    expect(
      calcularCambiosPerfil(
        { ...usuario, apellido: null },
        { nombre: 'Sofía', apellido: '', email: 'sofia@vesta.dev' },
      ),
    ).toEqual({});
  });

  it('con el nombre vacío devuelve el campo, para que la pantalla lo rechace', () => {
    const cambios = calcularCambiosPerfil(usuario, {
      nombre: '  ',
      apellido: 'Martínez',
      email: 'sofia@vesta.dev',
    });

    expect(cambios).toEqual({ nombre: '' });
  });

  it('sin usuario (sesión a medio cargar) manda lo que tenga valor', () => {
    // El apellido vacío no viaja: no hay nada que borrar del otro lado.
    expect(
      calcularCambiosPerfil(null, { nombre: 'Juan', apellido: '', email: 'juan@vesta.dev' }),
    ).toEqual({ nombre: 'Juan', email: 'juan@vesta.dev' });
  });
});

describe('iniciales', () => {
  it('toma la primera letra del nombre y del apellido', () => {
    expect(iniciales('Sofía', 'Martínez')).toBe('SM');
  });

  it('con solo nombre devuelve una letra', () => {
    expect(iniciales('Sofía', null)).toBe('S');
  });

  it('ignora espacios al principio', () => {
    expect(iniciales('  Sofía', '  Martínez')).toBe('SM');
  });

  it('sin datos devuelve un interrogante', () => {
    expect(iniciales(null, null)).toBe('?');
    expect(iniciales('', '')).toBe('?');
  });
});
