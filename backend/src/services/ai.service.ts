import { GoogleGenAI } from '@google/genai';
import { config } from '../config/config.js';
import { AppError } from '../utils/app.error.js';
import { recipesResponseSchema, type RecipeDTO } from '../validations/recipe.validation.js';

const TIMEOUT_MS = 30_000;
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

async function callGemini(prompt: string): Promise<string> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: config.ai.model,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.7,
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
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const raw = await withTimeout(callGemini(buildPrompt(ingredientes)), TIMEOUT_MS);
      const parsed = recipesResponseSchema.parse(JSON.parse(raw));
      return parsed.recetas;
    } catch (err) {
      if (err instanceof AppError) throw err; // config faltante → no reintentar
      lastError = err;
      if (attempt < MAX_RETRIES) await sleep((attempt + 1) * 600);
    }
  }

  console.error('IA: falló la generación tras reintentos:', lastError);
  throw AppError.serviceUnavailable(
    'No pudimos generar recetas ahora, probá de nuevo en un momento',
  );
}
