import {
  cambioEsBueno,
  fechaCorta,
  fechaDelDia,
  formatearCambioKg,
  formatearKg,
  marcasEjeKg,
  mensajeStock,
  resumenDia,
  tituloDia,
} from '../dieta';
import type { PlanMeal } from '@/api/diet.api';

const comida = (dia: number, calorias: number, completada: boolean): PlanMeal => ({
  id: dia * 10 + calorias,
  dia,
  momento: 'almuerzo',
  titulo: 'x',
  descripcion: null,
  calorias,
  proteinasG: 10,
  carbohidratosG: 20,
  grasasG: 5,
  tiempoMinutos: 10,
  completada,
  ingredientesTotal: 3,
  ingredientesFaltantes: 0,
});

describe('fechas del plan', () => {
  it('suma días desde el lunes, cruzando de mes', () => {
    expect(fechaDelDia('2026-11-30', 0)).toEqual({ numero: 30, mes: 'nov' });
    expect(fechaDelDia('2026-11-30', 1)).toEqual({ numero: 1, mes: 'dic' });
    expect(tituloDia('2026-11-30', 6)).toBe('Domingo 6 dic');
  });
});

describe('resumenDia', () => {
  it('suma solo las comidas de ese día y separa lo que ya se comió', () => {
    const r = resumenDia([comida(0, 400, true), comida(0, 600, false), comida(1, 999, true)], 0);
    expect(r).toMatchObject({ total: 2, hechas: 1, caloriasPlan: 1000, caloriasHechas: 400 });
    expect(r.proteinasG).toBe(20);
  });
});

describe('mensajeStock', () => {
  it('cuenta lo descontado y lo que hay que revisar', () => {
    const m = mensajeStock({
      accion: 'descontado',
      productos: [{ nombre: 'Huevo', cantidadTexto: '2 unidades' }],
      revisar: ['Arroz'],
    });
    expect(m?.texto).toBe('Descontamos de tu Alacena: Huevo (2 unidades).');
    expect(m?.revisar).toMatch(/Arroz/);
  });

  it('no dice nada si no se movió nada', () => {
    expect(mensajeStock({ accion: 'ninguno', productos: [], revisar: [] })).toBeNull();
  });
});

describe('peso', () => {
  it('formatea kilos y cambios', () => {
    expect(formatearKg(82.44)).toBe('82,4 kg');
    expect(formatearCambioKg(-2.5)).toBe('−2,5 kg');
    expect(formatearCambioKg(1)).toBe('+1 kg');
    expect(fechaCorta('2026-12-01')).toBe('1 dic');
  });

  it('el cambio es bueno según el objetivo', () => {
    expect(cambioEsBueno(-2, 'bajar')).toBe(true);
    expect(cambioEsBueno(-2, 'subir')).toBe(false);
    expect(cambioEsBueno(0.5, 'mantener')).toBe(true);
  });

  it('arma marcas redondas que contienen los datos', () => {
    const m = marcasEjeKg(81.2, 84.7);
    expect(m[0]).toBeLessThanOrEqual(81.2);
    expect(m[m.length - 1]).toBeGreaterThanOrEqual(84.7);
    expect(m.length).toBeGreaterThanOrEqual(3);
    expect(m.length).toBeLessThanOrEqual(6);
    expect(m.every((v) => Number.isInteger(v * 2))).toBe(true); // múltiplos de 0,5
  });
});
