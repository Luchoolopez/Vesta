import { GoogleGenAI } from '@google/genai';
import { config } from '../config/config.js';
import { AppError } from '../utils/app.error.js';
import { recipesResponseSchema, type RecipeDTO } from '../validations/recipe.validation.js';
import { receiptResponseSchema, type ReceiptItemDTO } from '../validations/receipt.validation.js';
import { UNIDADES } from '../models/Product.model.js';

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
  },
): Promise<T> {
  const modelos = [...new Set([config.ai.model, config.ai.fallbackModel])].filter(Boolean);
  let indiceModelo = 0;
  let lastError: unknown;

  for (let intento = 0; intento <= MAX_RETRIES; intento++) {
    const modelo = modelos[indiceModelo];
    try {
      const raw = await withTimeout(
        callGemini(modelo, contents, opciones.temperature),
        opciones.timeoutMs,
      );
      return opciones.parse(raw);
    } catch (err) {
      if (err instanceof AppError) throw err; // config faltante → no reintentar
      lastError = err;

      if (estaSaturado(err) && indiceModelo < modelos.length - 1) {
        indiceModelo += 1;
        console.warn(`IA: ${modelo} saturado, probando con ${modelos[indiceModelo]}`);
        continue; // sin backoff: el respaldo es otro modelo, no el mismo saturado
      }

      if (intento < MAX_RETRIES) await sleep((intento + 1) * 600);
    }
  }

  console.error('IA: falló tras reintentos:', lastError);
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

async function callGemini(
  modelo: string,
  contents: Contents,
  temperature: number,
): Promise<string> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: modelo,
    contents,
    config: {
      responseMimeType: 'application/json',
      temperature,
      // Desactiva el "thinking" de los flash 2.5+/3.x → mucho más rápido y barato.
      thinkingConfig: { thinkingBudget: 0 },
    },
  });
  const text = response.text;
  if (!text) throw new Error('Respuesta vacía de Gemini');
  return text;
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
    // temperature 0: leer un ticket es transcribir, no crear.
    temperature: 0,
    timeoutMs: RECEIPT_TIMEOUT_MS,
    parse: (raw) => receiptResponseSchema.parse(JSON.parse(raw)).productos,
    mensajeError: 'No pudimos leer el recibo ahora, probá de nuevo en un momento',
  });
}
