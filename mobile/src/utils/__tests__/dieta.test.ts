import { fechaDelDia, mensajeStock, resumenDia, tituloDia } from '../dieta';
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
