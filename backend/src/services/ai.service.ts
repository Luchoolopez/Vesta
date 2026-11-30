import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { config } from '../config/config.js';
import { AppError } from '../utils/app.error.js';
import { recipesResponseSchema, type RecipeDTO } from '../validations/recipe.validation.js';
import { receiptResponseSchema, type ReceiptItemDTO } from '../validations/receipt.validation.js';
import { UNIDADES } from '../models/Product.model.js';
import {
  mealPlanResponseSchema,
  mealStepsResponseSchema,
  UNIDADES_PLAN,
  type MealAiDTO,
} from '../validations/diet.validation.js';
import type { IngredientePlan, Momento } from '../models/MealPlanMeal.model.js';
import {
  pasosJsonSchema,
  planJsonSchema,
  recetasJsonSchema,
  reciboJsonSchema,
} from '../validations/ai.schemas.js';

const TIMEOUT_MS = 30_000;
/** Leer imágenes tarda más que generar texto. */
const RECEIPT_TIMEOUT_MS = 60_000;
const MAX_RETRIES = 2;

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!config.ai.apiKey) {
    throw AppError.serviceUnavailable('La IA no está configurada (falta GEMINI_API_KEY)');
  }
  client ??= new GoogleGenAI({ apiKey: config.ai.apiKey });
  return client;
}

function buildPrompt(ingredientes: string[]): string {
  return [
    'Sos un asistente de cocina. Con los ingredientes disponibles en casa, proponé',
    '3 recetas cocinables usando SOLO esos ingredientes (podés asumir básicos: sal,',
    'pimienta, agua, aceite). No inventes ingredientes que no estén en la lista.',
    'Escribí en español rioplatense, pasos concretos y cortos.',
    '',
    `Ingredientes disponibles: ${ingredientes.join(', ')}.`,
    '',
    'Para cada receta estimá el tiempo en minutos, cuántas porciones rinde y la dificultad',
    '(\'Fácil\', \'Media\' o \'Difícil\', exactamente uno de esos tres valores).',
    '',
    'Respondé ÚNICAMENTE con JSON válido, sin texto adicional, con esta forma exacta:',
    '{"recetas":[{"titulo":"string","ingredientes":["string"],"pasos":["string"],' +
      '"tiempoMinutos":20,"dificultad":"Fácil","porciones":2}]}',
  ].join('\n');
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini timeout')), ms),
    ),
  ]);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Gemini devuelve 503 UNAVAILABLE cuando el modelo está saturado. Pasa seguido
 * y no es culpa de la foto ni del pedido, así que conviene decirlo distinto: el
 * mensaje genérico hace que la gente reintente cambiando cosas al pedo.
 */
function estaSaturado(err: unknown): boolean {
  const mensaje = err instanceof Error ? err.message : String(err);
  return mensaje.includes('UNAVAILABLE') || mensaje.includes('high demand');
}

/**
 * 429 de Gemini: se agotó la cuota de ESE modelo. Reintentar contra el mismo no
 * sirve; la cuota es por modelo, así que el de respaldo suele tener margen.
 */
function sinCuota(err: unknown): boolean {
  const mensaje = err instanceof Error ? err.message : String(err);
  return mensaje.includes('RESOURCE_EXHAUSTED') || mensaje.includes('"code":429');
}

/**
 * Pide JSON a Gemini con reintentos y modelo de respaldo.
 *
 * Lo importante es el respaldo: cuando un modelo está saturado devuelve 503
 * **siempre**, así que reintentar contra el mismo es tiempo perdido (medido:
 * 40-80s por intento). Ante saturación se pasa al modelo de respaldo, que suele
 * estar descargado justo porque es menos popular.
 */
async function pedirJson<T>(
  contents: Contents,
  opciones: {
    temperature: number;
    timeoutMs: number;
    parse: (raw: string) => T;
    /** Qué decirle a la persona si no salió ni con el respaldo. */
    mensajeError: string;
    /** Reintentos máximos (por defecto MAX_RETRIES). Los pedidos largos usan menos. */
    reintentos?: number;
    /** Modelo principal del pedido (por defecto `config.ai.model`). */
    modelo?: string;
    /**
     * JSON Schema de la respuesta. Gemini lo usa para generar (no solo para
     * validar después), así que la respuesta llega siempre con la forma pedida
     * y se evitan reintentos por JSON inválido. Zod sigue validando los rangos.
     */
    schema?: Record<string, unknown>;
  },
): Promise<T> {
  const modelos = [
    ...new Set([opciones.modelo ?? config.ai.model, config.ai.fallbackModel, config.ai.model]),
  ].filter(Boolean);
  let indiceModelo = 0;
  let lastError: unknown;
  const maxReintentos = opciones.reintentos ?? MAX_RETRIES;

  for (let intento = 0; intento <= maxReintentos; intento++) {
    const modelo = modelos[indiceModelo];
    const inicio = Date.now();
    try {
      const raw = await withTimeout(
        callGemini(modelo, contents, opciones.temperature, opciones.schema),
        opciones.timeoutMs,
      );
      const resultado = opciones.parse(raw);
      console.info(`IA: ${modelo} respondió en ${Date.now() - inicio} ms`);
      return resultado;
    } catch (err) {
      if (err instanceof AppError) throw err; // config faltante → no reintentar
      lastError = err;
      // Sin esto los reintentos eran invisibles: un pedido que tardaba 2 minutos
      // no dejaba rastro de por qué.
      console.warn(
        `IA: ${modelo} falló en el intento ${intento + 1} tras ${Date.now() - inicio} ms:`,
        err instanceof Error ? err.message.slice(0, 200) : err,
      );

      if ((estaSaturado(err) || sinCuota(err)) && indiceModelo < modelos.length - 1) {
        indiceModelo += 1;
        console.warn(`IA: ${modelo} saturado o sin cuota, probando con ${modelos[indiceModelo]}`);
        continue; // sin backoff: el respaldo es otro modelo, no el mismo saturado
      }

      if (intento < maxReintentos) await sleep((intento + 1) * 600);
    }
  }

  console.error('IA: falló tras reintentos:', lastError);
  if (sinCuota(lastError)) {
    throw AppError.tooMany('Se alcanzó el límite de uso de la IA por ahora. Probá de nuevo más tarde.');
  }
  throw AppError.serviceUnavailable(
    estaSaturado(lastError)
      ? 'La IA está saturada en este momento. Esperá un minuto y volvé a intentar.'
      : opciones.mensajeError,
  );
}

/** Una foto para mandarle a Gemini (base64 sin el prefijo `data:`). */
export interface ImagenInline {
  mimeType: string;
  data: string;
}

type Contents = Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];

/** Modelos que rechazaron el nivel de razonamiento configurado: se piden sin fijarlo. */
const sinNivelDeRazonamiento = new Set<string>();

async function callGemini(
  modelo: string,
  contents: Contents,
  temperature: number,
  schema?: Record<string, unknown>,
): Promise<string> {
  const ai = getClient();
  const fijarNivel = !sinNivelDeRazonamiento.has(modelo);

  try {
    const response = await ai.models.generateContent({
      model: modelo,
      contents,
      config: {
        responseMimeType: 'application/json',
        ...(schema ? { responseJsonSchema: schema } : {}),
        temperature,
        // Razonamiento mínimo: para estas tareas no mejora el resultado y
        // multiplicaba el tiempo de respuesta.
        ...(fijarNivel
          ? { thinkingConfig: { thinkingLevel: config.ai.thinkingLevel as ThinkingLevel } }
          : {}),
      },
    });
    const text = response.text;
    if (!text) throw new Error('Respuesta vacía de Gemini');
    return text;
  } catch (err) {
    // Algunos modelos no aceptan todos los niveles (3.8 rechaza MINIMAL). Se
    // recuerda y se reintenta una vez sin fijarlo, con su nivel por defecto.
    const mensaje = err instanceof Error ? err.message : String(err);
    if (fijarNivel && mensaje.includes('INVALID_ARGUMENT') && /thinking/i.test(mensaje)) {
      sinNivelDeRazonamiento.add(modelo);
      return callGemini(modelo, contents, temperature, schema);
    }
    throw err;
  }
}

/**
 * Pide recetas a Gemini y devuelve SOLO recetas válidas (parseadas + Zod).
 * Manejo de errores:
 *  - Sin key → 503 (AppError, no reintenta).
 *  - Timeout / 5xx / JSON inválido → reintenta con backoff (máx MAX_RETRIES).
 *  - Si agota reintentos → 503 con mensaje amable (nunca recetas fake).
 */
export async function generateRecipes(ingredientes: string[]): Promise<RecipeDTO[]> {
  return pedirJson(buildPrompt(ingredientes), {
    modelo: config.ai.fastModel,
    schema: recetasJsonSchema,
    temperature: 0.7,
    timeoutMs: TIMEOUT_MS,
    parse: (raw) => recipesResponseSchema.parse(JSON.parse(raw)).recetas,
    mensajeError: 'No pudimos generar recetas ahora, probá de nuevo en un momento',
  });
}

function buildReceiptPrompt(): string {
  return [
    'Sos un asistente que lee tickets/recibos de supermercado argentinos.',
    'En las imágenes hay UN mismo recibo (pueden ser varias fotos de partes distintas).',
    '',
    'Extraé SOLO los productos comprados. Reglas:',
    '- Ignorá totales, subtotales, IVA, descuentos, medios de pago, CUIT, fecha,',
    '  número de ticket, puntos, promociones y cualquier línea que no sea un producto.',
    '- Los tickets abrevian: expandí el nombre a algo legible para una persona',
    '  (ej: "LECHE LS ENT 1L" -> "Leche entera 1L").',
    '- Escribí los nombres en español rioplatense, con mayúscula solo al inicio.',
    '- Si el mismo producto aparece repetido, sumá las cantidades en una sola línea.',
    '- La cantidad es cuántas unidades se compraron. Si el ticket muestra peso',
    '  (ej 0.5 kg), poné cantidad 0.5 y unidad "kg".',
    '- Si una línea no se llega a leer, omitila. NO inventes productos.',
    '',
    `La unidad tiene que ser exactamente una de: ${UNIDADES.join(', ')}.`,
    'Si no estás seguro, usá "unidad".',
    '',
    'Respondé ÚNICAMENTE con JSON válido, sin texto adicional, con esta forma exacta:',
    '{"productos":[{"nombre":"string","cantidad":1,"unidad":"unidad"}]}',
    'Si no se puede leer ningún producto, respondé {"productos":[]}.',
  ].join('\n');
}

/**
 * Lee un recibo de compra a partir de una o más fotos.
 *
 * Mismo manejo de errores que las recetas: sin key -> 503 sin reintentar,
 * timeout/JSON inválido -> reintenta con backoff, y si agota -> 503. Nunca
 * devuelve productos inventados: si no pudo leer, la lista viene vacía.
 */
export async function readReceipt(imagenes: ImagenInline[]): Promise<ReceiptItemDTO[]> {
  const contents = [
    {
      role: 'user' as const,
      parts: [
        { text: buildReceiptPrompt() },
        ...imagenes.map((img) => ({
          inlineData: { mimeType: img.mimeType, data: img.data },
        })),
      ],
    },
  ];

  return pedirJson(contents, {
    schema: reciboJsonSchema,
    // temperature 0: leer un ticket es transcribir, no crear.
    temperature: 0,
    timeoutMs: RECEIPT_TIMEOUT_MS,
    parse: (raw) => receiptResponseSchema.parse(JSON.parse(raw)).productos,
    mensajeError: 'No pudimos leer el recibo ahora, probá de nuevo en un momento',
  });
}

// ===== Dieta =====

/**
 * Timeout de cada mitad del plan. Medido: una mitad responde en 14-21 s, pero
 * de vez en cuando Gemini deja un pedido colgado sin responder nunca. Cortar a
 * los 35 s y reintentar sale mucho más rápido que esperar un timeout largo.
 */
const PLAN_TIMEOUT_MS = 35_000;

/**
 * La semana se pide en dos tandas en paralelo. Pedida entera, un plan de 4
 * comidas por día (28 platos) tardaba ~2 minutos: la latencia de Gemini crece
 * con el largo de la respuesta, así que partirla casi la divide por dos.
 */
const TANDAS_DIAS: number[][] = [
  [0, 1, 2, 3],
  [4, 5, 6],
];

const NOMBRE_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** Qué parte de las calorías del día va a cada comida. */
const REPARTO: Record<Momento, number> = {
  desayuno: 0.25,
  almuerzo: 0.35,
  merienda: 0.1,
  cena: 0.3,
};

export interface PedidoPlan {
  objetivo: 'bajar' | 'mantener' | 'subir';
  calorias: number;
  proteinasG: number;
  momentos: Momento[];
  noLeGustan: string[];
  restricciones: string[];
  /** Lo que ya hay en la despensa del hogar, para aprovecharlo. */
  despensa: string[];
}

const OBJETIVO_TEXTO = {
  bajar: 'bajar de peso de forma gradual',
  mantener: 'mantener el peso comiendo equilibrado',
  subir: 'subir de peso (ganar masa muscular)',
} as const;

function buildPlanPrompt(p: PedidoPlan, dias: number[]): string {
  // El reparto se recalcula sobre los momentos que hay: con 3 comidas la
  // merienda no existe y su parte se reparte entre las demás.
  const totalReparto = p.momentos.reduce((acc, m) => acc + REPARTO[m], 0);
  const reparto = p.momentos
    .map((m) => `cada ${m} ~${Math.round((p.calorias * REPARTO[m]) / totalReparto)} kcal`)
    .join(', ');

  return [
    'Sos nutricionista y cocinero. Estás armando un plan de comidas semanal (dia 0 = lunes … dia 6 = domingo)',
    'para UNA persona, con comida casera, simple y con ingredientes de supermercado argentino.',
    `En esta respuesta armá SOLO estos días: ${dias.map((d) => `${NOMBRE_DIA[d]} (dia ${d})`).join(', ')}.`,
    '',
    `Objetivo: ${OBJETIVO_TEXTO[p.objetivo]}.`,
    `Calorías por día: ${p.calorias} kcal (la suma de cada día tiene que quedar a ±8%).`,
    `Proteínas por día: alrededor de ${p.proteinasG} g.`,
    `Comidas de cada día (exactamente estas, una de cada una): ${p.momentos.join(', ')}.`,
    `Calorías por comida (respetalas, son las que hacen dar el total del día): ${reparto}.`,
    p.restricciones.length
      ? `RESTRICCIONES Y ALERGIAS (obligatorio respetarlas, sin excepción): ${p.restricciones.join(', ')}.`
      : 'No tiene restricciones alimentarias.',
    p.noLeGustan.length
      ? `NO le gustan (no los uses en ninguna comida): ${p.noLeGustan.join(', ')}.`
      : '',
    p.despensa.length
      ? `Ya tiene en casa: ${p.despensa.join(', ')}. Usalos en algunas comidas, pero la variedad es más importante: no armes todo alrededor de esos productos.`
      : '',
    '',
    'Reglas:',
    '- Variá: no repitas el mismo plato en estos días.',
    '- Alterná la proteína principal de almuerzos y cenas (ej. pollo, carne vacuna, cerdo, huevo, legumbres, queso):',
    '  ninguna puede aparecer en más de 2 de esas comidas por cada 2 días.',
    '- Reutilizá ingredientes entre días para que la compra sea corta y no se desperdicie nada.',
    '- Nombres de ingredientes genéricos y en singular cuando se pueda (ej "Pechuga de pollo", "Huevo"), sin marcas.',
    `- Cantidades para 1 porción. La unidad tiene que ser exactamente una de: ${UNIDADES_PLAN.join(', ')}.`,
    '- No listes sal, pimienta ni agua como ingredientes.',
    '- "descripcion" es UNA línea corta que haga dar ganas de comerlo.',
    '- Escribí en español rioplatense.',
    '',
    'Respondé ÚNICAMENTE con JSON válido, sin texto adicional, con esta forma exacta:',
    '{"comidas":[{"dia":0,"momento":"desayuno","titulo":"string","descripcion":"string",' +
      '"ingredientes":[{"nombre":"Avena","cantidad":40,"unidad":"g"}],' +
      '"calorias":350,"proteinasG":15,"carbohidratosG":50,"grasasG":8,"tiempoMinutos":10}]}',
  ]
    // Las líneas opcionales vacías no dejan dos renglones en blanco seguidos.
    .filter((linea, i, todas) => linea !== '' || todas[i - 1] !== '')
    .join('\n');
}

/**
 * Se queda con una comida por día y momento, y exige que estén todas.
 *
 * Si falta alguna se lanza un error común (no AppError) para que `pedirJson`
 * lo trate como respuesta inválida y reintente: un plan con huecos rompe el
 * calendario.
 */
/** Cuánto se puede desviar un día del objetivo de calorías antes de rechazarlo. */
const TOLERANCIA_CALORIAS = 0.12;

function completarPlan(
  comidas: MealAiDTO[],
  momentos: Momento[],
  dias: number[],
  calorias: number,
): MealAiDTO[] {
  const vistas = new Map<string, MealAiDTO>();
  for (const c of comidas) {
    if (!momentos.includes(c.momento) || !dias.includes(c.dia)) continue;
    const clave = `${c.dia}-${c.momento}`;
    if (!vistas.has(clave)) vistas.set(clave, c);
  }

  const esperadas = dias.length * momentos.length;
  if (vistas.size !== esperadas) {
    throw new Error(`Plan incompleto: ${vistas.size}/${esperadas} comidas`);
  }

  // Un día muy lejos del objetivo arruina el seguimiento de calorías: se trata
  // como respuesta inválida y la tanda se vuelve a pedir.
  const comidasOk = [...vistas.values()];
  for (const dia of dias) {
    const total = comidasOk.filter((c) => c.dia === dia).reduce((acc, c) => acc + c.calorias, 0);
    if (Math.abs(total - calorias) / calorias > TOLERANCIA_CALORIAS) {
      throw new Error(`Día ${dia} con ${total} kcal (objetivo ${calorias})`);
    }
  }
  return comidasOk;
}

/**
 * Pide a Gemini el plan semanal (sin los pasos de cada receta, que se piden
 * aparte al abrir la comida). Mismo manejo de errores que las recetas: nunca
 * se devuelve un plan inventado ante un fallo.
 */
export async function generateMealPlan(pedido: PedidoPlan): Promise<MealAiDTO[]> {
  // Si una tanda falla, falla todo: un plan con días vacíos rompe el calendario.
  const tandas = await Promise.all(
    TANDAS_DIAS.map((dias) =>
      pedirJson(buildPlanPrompt(pedido, dias), {
        modelo: config.ai.fastModel,
        schema: planJsonSchema(dias, pedido.momentos),
        temperature: 0.8,
        timeoutMs: PLAN_TIMEOUT_MS,
        // Cada intento puede tardar bastante: uno solo de respaldo alcanza.
        reintentos: 1,
        parse: (raw) =>
          completarPlan(
            mealPlanResponseSchema.parse(JSON.parse(raw)).comidas,
            pedido.momentos,
            dias,
            pedido.calorias,
          ),
        mensajeError: 'No pudimos armar tu plan ahora, probá de nuevo en un momento',
      }),
    ),
  );
  return tandas.flat();
}

export interface PedidoCambio {
  dia: number;
  momento: Momento;
  /** La que se reemplaza: no tiene que volver a salir. */
  titulo: string;
  calorias: number;
  proteinasG: number;
  /** Los otros platos de la semana, para no repetirlos. */
  otrosPlatos: string[];
  noLeGustan: string[];
  restricciones: string[];
  despensa: string[];
  preferencia: 'distinta' | 'rapida' | 'despensa';
}

/** Cuánto se puede alejar el reemplazo de las calorías de la comida original. */
const TOLERANCIA_CAMBIO = 0.15;

const PEDIDO_PREFERENCIA = {
  distinta: 'Que sea bien distinta a la que reemplaza (otro tipo de plato y otra proteína).',
  rapida: 'Que se prepare en 15 minutos o menos.',
  despensa:
    'Armala principalmente con lo que ya tiene en casa; si falta algo, que sea poco y fácil de conseguir.',
} as const;

function buildSwapPrompt(p: PedidoCambio): string {
  return [
    'Sos nutricionista y cocinero. Proponé UNA comida para reemplazar otra de un plan semanal,',
    'para UNA persona, casera y con ingredientes de supermercado argentino.',
    '',
    `Momento: ${p.momento} del ${NOMBRE_DIA[p.dia]} (dia ${p.dia}).`,
    `Calorías: alrededor de ${p.calorias} kcal (±10%). Proteínas: alrededor de ${p.proteinasG} g.`,
    `Reemplaza a: "${p.titulo}". No la repitas ni propongas una variante de esa.`,
    p.otrosPlatos.length
      ? `Ya están en la semana (no repitas ninguno): ${p.otrosPlatos.join('; ')}.`
      : '',
    PEDIDO_PREFERENCIA[p.preferencia],
    p.restricciones.length
      ? `RESTRICCIONES Y ALERGIAS (obligatorio respetarlas, sin excepción): ${p.restricciones.join(', ')}.`
      : '',
    p.noLeGustan.length ? `NO le gustan (no los uses): ${p.noLeGustan.join(', ')}.` : '',
    p.despensa.length ? `Tiene en casa: ${p.despensa.join(', ')}.` : '',
    '',
    `Cantidades para 1 porción. La unidad tiene que ser exactamente una de: ${UNIDADES_PLAN.join(', ')}.`,
    'No listes sal, pimienta ni agua. "descripcion" es UNA línea corta. Español rioplatense.',
    '',
    'Respondé ÚNICAMENTE con JSON válido con esta forma exacta (una sola comida en la lista):',
    `{"comidas":[{"dia":${p.dia},"momento":"${p.momento}","titulo":"string","descripcion":"string",` +
      '"ingredientes":[{"nombre":"string","cantidad":1,"unidad":"g"}],' +
      '"calorias":400,"proteinasG":20,"carbohidratosG":40,"grasasG":10,"tiempoMinutos":15}]}',
  ]
    .filter((linea, i, todas) => linea !== '' || todas[i - 1] !== '')
    .join('\n');
}

/**
 * Una comida nueva para reemplazar otra del plan, con las mismas calorías (así
 * el total del día no cambia) y sin repetir lo que ya hay en la semana.
 */
export async function generateMealSwap(pedido: PedidoCambio): Promise<MealAiDTO> {
  return pedirJson(buildSwapPrompt(pedido), {
    modelo: config.ai.fastModel,
    schema: planJsonSchema([pedido.dia], [pedido.momento]),
    temperature: 0.9,
    timeoutMs: TIMEOUT_MS,
    parse: (raw) => {
      const [comida] = mealPlanResponseSchema.parse(JSON.parse(raw)).comidas;
      if (comida.titulo.trim().toLowerCase() === pedido.titulo.trim().toLowerCase()) {
        throw new Error('Devolvió la misma comida');
      }
      if (Math.abs(comida.calorias - pedido.calorias) / pedido.calorias > TOLERANCIA_CAMBIO) {
        throw new Error(`Reemplazo con ${comida.calorias} kcal (pedidas ${pedido.calorias})`);
      }
      return { ...comida, dia: pedido.dia, momento: pedido.momento };
    },
    mensajeError: 'No pudimos encontrar otra comida ahora, probá de nuevo en un momento',
  });
}

/** Pasos de preparación de una comida puntual del plan. */
export async function generateMealSteps(comida: {
  titulo: string;
  /** Ya multiplicados por las porciones. */
  ingredientes: IngredientePlan[];
  porciones: number;
}): Promise<string[]> {
  const paraCuantos = comida.porciones === 1 ? '1 porción' : `${comida.porciones} porciones`;
  const prompt = [
    `Sos cocinero. Escribí la preparación paso a paso de esta receta, para ${paraCuantos}.`,
    `Receta: ${comida.titulo}.`,
    `Ingredientes: ${comida.ingredientes
      .map((i) => `${i.nombre} (${i.cantidad} ${i.unidad})`)
      .join(', ')}.`,
    'Usá solo esos ingredientes más sal, pimienta, agua y aceite si hacen falta.',
    'Entre 3 y 7 pasos concretos y cortos, en español rioplatense.',
    '',
    'Respondé ÚNICAMENTE con JSON válido con esta forma exacta: {"pasos":["string"]}',
  ].join('\n');

  return pedirJson(prompt, {
    modelo: config.ai.fastModel,
    schema: pasosJsonSchema,
    temperature: 0.5,
    timeoutMs: TIMEOUT_MS,
    parse: (raw) => mealStepsResponseSchema.parse(JSON.parse(raw)).pasos,
    mensajeError: 'No pudimos armar la receta ahora, probá de nuevo en un momento',
  });
}
