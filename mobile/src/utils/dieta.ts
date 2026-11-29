import type {
  Actividad,
  Momento,
  MovimientoStock,
  Objetivo,
  PlanMeal,
  Sexo,
} from '@/api/diet.api';
import type { TipoUbicacion } from '@/api/pantry.api';

export const MOMENTO_LABEL: Record<Momento, string> = {
  desayuno: 'Desayuno',
  almuerzo: 'Almuerzo',
  merienda: 'Merienda',
  cena: 'Cena',
};

export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const DIAS_LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/**
 * Fecha calendario del día `dia` (0 = lunes) de la semana que arranca en
 * `semanaInicio`. Se trabaja en UTC para que sumar días sea aritmética pura y
 * no se corra con la zona del teléfono.
 */
export function fechaDelDia(semanaInicio: string, dia: number): { numero: number; mes: string } {
  const [a, m, d] = semanaInicio.split('-').map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d + dia));
  return { numero: fecha.getUTCDate(), mes: MESES[fecha.getUTCMonth()] };
}

/** "Lunes 30 nov". */
export function tituloDia(semanaInicio: string, dia: number): string {
  const { numero, mes } = fechaDelDia(semanaInicio, dia);
  return `${DIAS_LARGOS[dia]} ${numero} ${mes}`;
}

export interface ResumenDia {
  total: number;
  hechas: number;
  caloriasPlan: number;
  caloriasHechas: number;
  proteinasG: number;
  carbohidratosG: number;
  grasasG: number;
}

/** Totales de un día del plan, para la tarjeta de progreso. */
export function resumenDia(comidas: PlanMeal[], dia: number): ResumenDia {
  return comidas
    .filter((c) => c.dia === dia)
    .reduce<ResumenDia>(
      (acc, c) => ({
        total: acc.total + 1,
        hechas: acc.hechas + (c.completada ? 1 : 0),
        caloriasPlan: acc.caloriasPlan + c.calorias,
        caloriasHechas: acc.caloriasHechas + (c.completada ? c.calorias : 0),
        proteinasG: acc.proteinasG + c.proteinasG,
        carbohidratosG: acc.carbohidratosG + c.carbohidratosG,
        grasasG: acc.grasasG + c.grasasG,
      }),
      {
        total: 0,
        hechas: 0,
        caloriasPlan: 0,
        caloriasHechas: 0,
        proteinasG: 0,
        carbohidratosG: 0,
        grasasG: 0,
      },
    );
}

/** "1.950" (separador de miles argentino). */
export function formatearKcal(kcal: number): string {
  return Math.round(kcal).toLocaleString('es-AR');
}

// ===== Opciones del cuestionario =====

export const OPCIONES_SEXO: { value: Sexo; label: string }[] = [
  { value: 'femenino', label: 'Mujer' },
  { value: 'masculino', label: 'Hombre' },
  { value: 'otro', label: 'Prefiero no decir' },
];

export const OPCIONES_ACTIVIDAD: { value: Actividad; label: string; detalle: string }[] = [
  { value: 'sedentaria', label: 'Poca actividad', detalle: 'Trabajo sentado, casi sin ejercicio' },
  { value: 'ligera', label: 'Algo activo', detalle: 'Camino o entreno 1 a 3 veces por semana' },
  { value: 'moderada', label: 'Activo', detalle: 'Entreno 3 a 5 veces por semana' },
  { value: 'intensa', label: 'Muy activo', detalle: 'Entreno fuerte casi todos los días' },
];

export const OPCIONES_OBJETIVO: { value: Objetivo; label: string; detalle: string }[] = [
  { value: 'bajar', label: 'Bajar de peso', detalle: 'De a poco, sin pasar hambre' },
  { value: 'mantener', label: 'Mantenerme', detalle: 'Comer equilibrado y ordenado' },
  { value: 'subir', label: 'Subir de peso', detalle: 'Ganar masa muscular' },
];

export const OBJETIVO_LABEL: Record<Objetivo, string> = {
  bajar: 'Bajar de peso',
  mantener: 'Mantener el peso',
  subir: 'Subir de peso',
};

/** Lo que más se suele rechazar; igual se puede escribir cualquier otra cosa. */
export const SUGERENCIAS_NO_ME_GUSTA = [
  'Pescado',
  'Mariscos',
  'Hígado',
  'Brócoli',
  'Coliflor',
  'Berenjena',
  'Zapallo',
  'Hongos',
  'Cebolla',
  'Morrón',
  'Remolacha',
  'Palta',
  'Legumbres',
  'Picante',
];

export const SUGERENCIAS_RESTRICCIONES = [
  'Vegetariano',
  'Vegano',
  'Sin TACC',
  'Sin lactosa',
  'Sin azúcar agregada',
  'Alergia al maní',
  'Alergia a frutos secos',
  'Alergia al huevo',
];

/**
 * Lo más común de tener en casa, agrupado por dónde se guarda. Lo usa el paso
 * "¿Qué tenés en casa?" del registro: cada producto cae en esa ubicación.
 */
export const DESPENSA_RAPIDA: { ubicacion: TipoUbicacion; titulo: string; productos: string[] }[] = [
  {
    ubicacion: 'fridge',
    titulo: 'Heladera',
    productos: ['Leche', 'Huevos', 'Queso', 'Yogur', 'Manteca', 'Jamón'],
  },
  {
    ubicacion: 'pantry',
    titulo: 'Almacén',
    productos: ['Arroz', 'Fideos', 'Avena', 'Harina', 'Aceite', 'Lentejas', 'Atún', 'Pan', 'Yerba'],
  },
  {
    ubicacion: 'produce',
    titulo: 'Frutas y verduras',
    productos: ['Papa', 'Cebolla', 'Tomate', 'Zanahoria', 'Lechuga', 'Banana', 'Manzana'],
  },
  {
    ubicacion: 'freezer',
    titulo: 'Freezer',
    productos: ['Pollo', 'Carne picada', 'Verduras congeladas'],
  },
];

/**
 * Texto para avisar qué se movió en la Alacena al marcar una comida.
 * null si no hay nada que contar.
 */
export function mensajeStock(stock: MovimientoStock): { texto: string; revisar: string | null } | null {
  const lista = stock.productos.map((p) => `${p.nombre} (${p.cantidadTexto})`).join(', ');
  const revisar = stock.revisar.length
    ? `Revisá cuánto te queda de ${stock.revisar.join(', ')}: la receta lo mide distinto que tu Alacena (por ejemplo, gramos contra paquetes) y no sabemos cuánto usaste.`
    : null;

  if (stock.accion === 'descontado') return { texto: `Descontamos de tu Alacena: ${lista}.`, revisar };
  if (stock.accion === 'devuelto') return { texto: `Devolvimos a tu Alacena: ${lista}.`, revisar: null };
  return revisar ? { texto: 'No había nada para descontar automáticamente.', revisar } : null;
}

/** "1 persona", "3 personas". */
export function personas(n: number): string {
  return `${n} ${n === 1 ? 'persona' : 'personas'}`;
}

// ===== Peso =====

/** "82,4 kg". */
export function formatearKg(kg: number): string {
  return `${String(Math.round(kg * 10) / 10).replace('.', ',')} kg`;
}

/** "−2,5 kg" / "+1 kg" / "0 kg" (con signo menos tipográfico). */
export function formatearCambioKg(kg: number): string {
  const abs = String(Math.round(Math.abs(kg) * 10) / 10).replace('.', ',');
  if (kg === 0) return '0 kg';
  return `${kg < 0 ? '−' : '+'}${abs} kg`;
}

/** "30 nov" desde `YYYY-MM-DD`. */
export function fechaCorta(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  return `${f.getUTCDate()} ${MESES[f.getUTCMonth()]}`;
}

/**
 * ¿El cambio va en la dirección del objetivo? Define si se muestra como logro o
 * no: bajar es bueno para quien quiere bajar y malo para quien quiere subir.
 */
export function cambioEsBueno(cambioKg: number, objetivo: Objetivo | null): boolean | null {
  if (cambioKg === 0 || !objetivo) return null;
  if (objetivo === 'bajar') return cambioKg < 0;
  if (objetivo === 'subir') return cambioKg > 0;
  return Math.abs(cambioKg) <= 1; // mantener: poca variación es lo esperado
}

/**
 * Marcas "redondas" para el eje de kilos: entre 3 y 5, con un paso de 0,5 / 1 /
 * 2 / 5 kg según el rango, y un margen para que la línea no toque los bordes.
 */
export function marcasEjeKg(min: number, max: number): number[] {
  const rango = Math.max(max - min, 1);
  const paso = [0.5, 1, 2, 5, 10].find((p) => rango / p <= 4) ?? 20;
  const desde = Math.floor((min - paso * 0.25) / paso) * paso;
  const hasta = Math.ceil((max + paso * 0.25) / paso) * paso;
  const marcas: number[] = [];
  for (let v = desde; v <= hasta + 1e-9; v += paso) marcas.push(Math.round(v * 10) / 10);
  return marcas;
}
