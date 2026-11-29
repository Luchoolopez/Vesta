import { Op } from 'sequelize';
import { NutritionProfile, WeightLog } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import { fechaEn, hoy } from '../utils/fecha.handle.js';
import { calcularObjetivo, imc } from '../utils/nutricion.js';
import type { WeightLogInput } from '../validations/diet.validation.js';

/** Cuánto historial se muestra (el gráfico de medio año entra en un celular). */
const DIAS_HISTORIAL = 180;
/** Ventana para estimar el ritmo semanal: lo último, no toda la historia. */
const DIAS_TENDENCIA = 28;
/** Bajar más rápido que esto de forma sostenida ya no es "de a poco". */
const MAX_BAJA_SEMANAL_KG = 1;
/** Subir más rápido que esto suele ser grasa, no músculo. */
const MAX_SUBA_SEMANAL_KG = 0.5;

const redondear1 = (n: number) => Math.round(n * 10) / 10;

const aDia = (fecha: string) => {
  const [a, m, d] = fecha.split('-').map(Number);
  return Date.UTC(a, m - 1, d) / 86_400_000;
};

/**
 * Kilos por semana según los registros (pendiente de una regresión lineal).
 * null si no hay datos suficientes: dos pesadas el mismo fin de semana no
 * dicen nada de un ritmo.
 */
export function tendenciaSemanal(registros: { fecha: string; pesoKg: number }[]): number | null {
  if (registros.length < 2) return null;
  const xs = registros.map((r) => aDia(r.fecha));
  if (Math.max(...xs) - Math.min(...xs) < 7) return null;

  const ys = registros.map((r) => r.pesoKg);
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? null : Math.round((num / den) * 7 * 100) / 100;
}

/**
 * El peso del perfil es siempre el del último registro, y con él se recalculan
 * las calorías: al bajar de peso el cuerpo gasta menos, y un objetivo fijo
 * dejaría de servir. Devuelve el objetivo anterior y el nuevo para avisar.
 */
async function sincronizarPerfil(userId: number) {
  const [perfil, ultimo] = await Promise.all([
    NutritionProfile.findOne({ where: { userId } }),
    WeightLog.findOne({ where: { userId }, order: [['fecha', 'DESC']] }),
  ]);
  if (!perfil || !ultimo) return null;

  const antes = perfil.caloriasObjetivo;
  if (perfil.pesoKg !== ultimo.pesoKg) {
    const { calorias } = calcularObjetivo({ ...perfil.get(), pesoKg: ultimo.pesoKg });
    await perfil.update({ pesoKg: ultimo.pesoKg, caloriasObjetivo: calorias });
  }
  return antes !== perfil.caloriasObjetivo
    ? { anterior: antes, nuevo: perfil.caloriasObjetivo }
    : null;
}

/**
 * Anota el peso del perfil como registro de hoy, si cambió respecto del último.
 * Lo usa el cuestionario: así el gráfico arranca con el peso inicial y editar
 * otras preferencias no ensucia el historial.
 */
export async function registrarDesdePerfil(userId: number, pesoKg: number): Promise<void> {
  const ultimo = await WeightLog.findOne({ where: { userId }, order: [['fecha', 'DESC']] });
  if (ultimo && ultimo.pesoKg === pesoKg) return;
  await upsert(userId, hoy(), pesoKg);
}

async function upsert(userId: number, fecha: string, pesoKg: number) {
  const existente = await WeightLog.findOne({ where: { userId, fecha } });
  if (existente) return existente.update({ pesoKg: redondear1(pesoKg) });
  return WeightLog.create({ userId, fecha, pesoKg: redondear1(pesoKg) });
}

/** Registra (o corrige) el peso de un día. */
export async function registrar(userId: number, input: WeightLogInput) {
  const fecha = input.fecha ?? hoy();
  if (fecha > hoy()) throw AppError.badRequest('No se puede registrar un peso a futuro');
  if (fecha < fechaEn(-365 * 2)) throw AppError.badRequest('Esa fecha es demasiado vieja');

  await upsert(userId, fecha, input.pesoKg);
  const objetivo = await sincronizarPerfil(userId);
  return { ...(await resumen(userId)), objetivoCambio: objetivo };
}

/** Borra un registro (y el perfil vuelve al peso del anterior). */
export async function borrar(userId: number, id: number) {
  const registro = await WeightLog.findOne({ where: { id, userId } });
  if (!registro) throw AppError.notFound('Registro no encontrado');
  await registro.destroy();
  const objetivo = await sincronizarPerfil(userId);
  return { ...(await resumen(userId)), objetivoCambio: objetivo };
}

/**
 * Historial y resumen para la pantalla de seguimiento.
 *
 * Además de los números, devuelve un aviso si el ritmo es demasiado rápido: el
 * plan apunta a cambios graduales y la app no debería festejar una baja brusca.
 */
export async function resumen(userId: number) {
  const [registros, perfil, primero] = await Promise.all([
    WeightLog.findAll({
      where: { userId, fecha: { [Op.gte]: fechaEn(-DIAS_HISTORIAL) } },
      order: [['fecha', 'ASC']],
      attributes: ['id', 'fecha', 'pesoKg'],
    }),
    NutritionProfile.findOne({ where: { userId } }),
    WeightLog.findOne({ where: { userId }, order: [['fecha', 'ASC']] }),
  ]);

  const lista = registros.map((r) => ({ id: r.id, fecha: r.fecha, pesoKg: r.pesoKg }));
  const actual = lista.at(-1) ?? null;

  const desde = fechaEn(-DIAS_TENDENCIA);
  const tendencia = tendenciaSemanal(lista.filter((r) => r.fecha >= desde));

  let aviso: string | null = null;
  if (tendencia !== null && tendencia < -MAX_BAJA_SEMANAL_KG) {
    aviso =
      'Estás bajando más de 1 kg por semana. Es más rápido de lo recomendable: comé todas las comidas del plan y, si sigue así, consultá con un profesional.';
  } else if (tendencia !== null && tendencia > MAX_SUBA_SEMANAL_KG && perfil?.objetivo === 'subir') {
    aviso = 'Estás subiendo más de medio kilo por semana. Subir de a poco ayuda a que sea músculo y no grasa.';
  } else if (tendencia !== null && tendencia > MAX_SUBA_SEMANAL_KG && perfil?.objetivo === 'bajar') {
    aviso = 'Tu peso viene subiendo. Revisá que estés siguiendo las comidas del plan.';
  }

  return {
    registros: lista,
    actual,
    /** El primer registro de todos: "bajaste X desde que empezaste". */
    inicial: primero ? { fecha: primero.fecha, pesoKg: primero.pesoKg } : null,
    cambioKg: actual && primero ? redondear1(actual.pesoKg - primero.pesoKg) : null,
    imc: actual && perfil ? imc(actual.pesoKg, perfil.alturaCm) : null,
    objetivo: perfil?.objetivo ?? null,
    /** Kg por semana en las últimas 4 semanas (negativo = bajando). */
    tendenciaSemanal: tendencia,
    diasDesdeUltimo: actual ? Math.round(aDia(hoy()) - aDia(actual.fecha)) : null,
    aviso,
  };
}
