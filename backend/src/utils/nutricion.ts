import type { Actividad, Objetivo, Sexo } from '../models/NutritionProfile.model.js';

/** Factor de actividad física sobre el metabolismo basal (escala estándar). */
const FACTOR_ACTIVIDAD: Record<Actividad, number> = {
  sedentaria: 1.2,
  ligera: 1.375,
  moderada: 1.55,
  intensa: 1.725,
};

/** Déficit para bajar: 20% del gasto, pero nunca más de 600 kcal por día. */
const DEFICIT_PORCENTAJE = 0.2;
const DEFICIT_MAXIMO = 600;
/** Superávit para subir: 12% del gasto, tope 450 kcal. */
const SUPERAVIT_PORCENTAJE = 0.12;
const SUPERAVIT_MAXIMO = 450;

/**
 * Piso de calorías. Por debajo de esto una dieta deja de ser algo que una app
 * puede recomendar sin supervisión profesional.
 */
const PISO_CALORIAS: Record<Sexo, number> = {
  masculino: 1500,
  femenino: 1200,
  otro: 1350,
};

export interface DatosCalculo {
  sexo: Sexo;
  edad: number;
  alturaCm: number;
  pesoKg: number;
  actividad: Actividad;
  objetivo: Objetivo;
}

export interface ResultadoCalculo {
  /** Calorías diarias recomendadas, redondeadas a 50. */
  calorias: number;
  /** Gasto diario estimado (mantenimiento). */
  mantenimiento: number;
  /** Proteínas diarias sugeridas en gramos. */
  proteinasG: number;
  imc: number;
  /**
   * Objetivo que se aplicó de verdad. Puede diferir del pedido: a menores de 18
   * o a alguien con bajo peso no se le arma un déficit.
   */
  objetivoAplicado: Objetivo;
  /** Por qué se cambió el objetivo, para mostrárselo a la persona. */
  aviso: string | null;
}

const redondear50 = (n: number) => Math.round(n / 50) * 50;

/**
 * Metabolismo basal con Mifflin-St Jeor, la fórmula más usada hoy en la
 * práctica clínica. Para "otro" se usa el promedio de las dos constantes.
 */
export function metabolismoBasal({ sexo, edad, alturaCm, pesoKg }: DatosCalculo): number {
  const base = 10 * pesoKg + 6.25 * alturaCm - 5 * edad;
  const constante = sexo === 'masculino' ? 5 : sexo === 'femenino' ? -161 : -78;
  return base + constante;
}

export function imc(pesoKg: number, alturaCm: number): number {
  const m = alturaCm / 100;
  return Math.round((pesoKg / (m * m)) * 10) / 10;
}

/**
 * Calorías y proteínas objetivo.
 *
 * Lo calcula el backend y no la IA a propósito: tiene que dar siempre lo mismo
 * con los mismos datos y poder explicarse. La IA recibe el número y arma las
 * comidas para acercarse a él.
 */
export function calcularObjetivo(datos: DatosCalculo): ResultadoCalculo {
  const mantenimiento = metabolismoBasal(datos) * FACTOR_ACTIVIDAD[datos.actividad];
  const indice = imc(datos.pesoKg, datos.alturaCm);

  let objetivoAplicado = datos.objetivo;
  let aviso: string | null = null;

  if (datos.objetivo === 'bajar' && datos.edad < 18) {
    objetivoAplicado = 'mantener';
    aviso =
      'Como sos menor de 18, el plan apunta a comer equilibrado sin déficit. Para bajar de peso consultá con un profesional.';
  } else if (datos.objetivo === 'bajar' && indice < 18.5) {
    objetivoAplicado = 'mantener';
    aviso =
      'Tu peso ya está por debajo del rango saludable, así que el plan no recorta calorías. Si querés bajar, consultá con un profesional.';
  }

  let calorias = mantenimiento;
  if (objetivoAplicado === 'bajar') {
    calorias -= Math.min(mantenimiento * DEFICIT_PORCENTAJE, DEFICIT_MAXIMO);
  } else if (objetivoAplicado === 'subir') {
    calorias += Math.min(mantenimiento * SUPERAVIT_PORCENTAJE, SUPERAVIT_MAXIMO);
  }

  calorias = Math.max(calorias, PISO_CALORIAS[datos.sexo]);

  // Más proteína cuando hay cambio de peso: cuida músculo al bajar y lo
  // construye al subir.
  const gramosPorKg = objetivoAplicado === 'mantener' ? 1.2 : 1.6;

  return {
    calorias: redondear50(calorias),
    mantenimiento: redondear50(mantenimiento),
    proteinasG: Math.round(datos.pesoKg * gramosPorKg),
    imc: indice,
    objetivoAplicado,
    aviso,
  };
}
