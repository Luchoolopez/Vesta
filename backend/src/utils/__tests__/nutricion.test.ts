import { describe, it, expect } from 'vitest';
import { calcularObjetivo, metabolismoBasal, imc } from '../nutricion.js';
import type { DatosCalculo } from '../nutricion.js';

const base: DatosCalculo = {
  sexo: 'masculino',
  edad: 30,
  alturaCm: 180,
  pesoKg: 80,
  actividad: 'moderada',
  objetivo: 'mantener',
};

describe('nutricion', () => {
  it('metabolismo basal con Mifflin-St Jeor', () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780
    expect(metabolismoBasal(base)).toBe(1780);
    // mujer: misma base - 161
    expect(metabolismoBasal({ ...base, sexo: 'femenino' })).toBe(1614);
  });

  it('mantener = gasto diario, redondeado a 50', () => {
    const r = calcularObjetivo(base);
    // 1780 * 1.55 = 2759 → 2750
    expect(r.calorias).toBe(2750);
    expect(r.mantenimiento).toBe(2750);
    expect(r.objetivoAplicado).toBe('mantener');
    expect(r.aviso).toBeNull();
  });

  it('bajar recorta 20% pero nunca más de 600 kcal', () => {
    const r = calcularObjetivo({ ...base, objetivo: 'bajar' });
    // 20% de 2759 = 552 → 2207 → 2200
    expect(r.calorias).toBe(2200);

    const grande = calcularObjetivo({ ...base, pesoKg: 130, objetivo: 'bajar', actividad: 'intensa' });
    expect(grande.mantenimiento - grande.calorias).toBeLessThanOrEqual(650); // 600 + redondeo
  });

  it('subir suma un superávit moderado', () => {
    const r = calcularObjetivo({ ...base, objetivo: 'subir' });
    expect(r.calorias).toBeGreaterThan(r.mantenimiento);
    expect(r.calorias - r.mantenimiento).toBeLessThanOrEqual(500);
  });

  it('nunca baja del piso de calorías', () => {
    const r = calcularObjetivo({
      sexo: 'femenino',
      edad: 60,
      alturaCm: 150,
      pesoKg: 50,
      actividad: 'sedentaria',
      objetivo: 'bajar',
    });
    expect(r.calorias).toBeGreaterThanOrEqual(1200);
  });

  it('a menores de 18 no les arma déficit', () => {
    const r = calcularObjetivo({ ...base, edad: 16, objetivo: 'bajar' });
    expect(r.objetivoAplicado).toBe('mantener');
    expect(r.aviso).toMatch(/menor de 18/);
  });

  it('con bajo peso no les arma déficit', () => {
    const r = calcularObjetivo({ ...base, pesoKg: 55, objetivo: 'bajar' });
    expect(imc(55, 180)).toBeLessThan(18.5);
    expect(r.objetivoAplicado).toBe('mantener');
    expect(r.aviso).not.toBeNull();
  });
});
