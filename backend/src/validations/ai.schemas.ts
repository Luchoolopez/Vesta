/**
 * JSON Schemas que se le pasan a Gemini (`responseJsonSchema`) para que genere
 * directamente con la forma pedida.
 *
 * Son el "molde" de la respuesta; los rangos razonables (calorías, minutos,
 * cantidades) los sigue validando Zod después, que es la fuente de verdad.
 */
import { UNIDADES } from '../models/Product.model.js';
import { DIFICULTADES } from '../models/Recipe.model.js';
import type { Momento } from '../models/MealPlanMeal.model.js';
import { UNIDADES_PLAN } from './diet.validation.js';

type Schema = Record<string, unknown>;

const texto: Schema = { type: 'string' };
const entero: Schema = { type: 'integer' };
const listaDeTexto: Schema = { type: 'array', items: texto };

/** Objeto con todas sus propiedades obligatorias. */
function objeto(properties: Record<string, Schema>): Schema {
  return { type: 'object', properties, required: Object.keys(properties) };
}

export const recetasJsonSchema = objeto({
  recetas: {
    type: 'array',
    items: objeto({
      titulo: texto,
      ingredientes: listaDeTexto,
      pasos: listaDeTexto,
      tiempoMinutos: entero,
      dificultad: { type: 'string', enum: [...DIFICULTADES] },
      porciones: entero,
    }),
  },
});

export const reciboJsonSchema = objeto({
  productos: {
    type: 'array',
    items: objeto({
      nombre: texto,
      cantidad: { type: 'number' },
      unidad: { type: 'string', enum: [...UNIDADES] },
    }),
  },
});

export const pasosJsonSchema = objeto({ pasos: listaDeTexto });

/**
 * Una tanda del plan semanal. Los días y momentos se restringen a los de la
 * tanda, así el modelo no puede devolver un martes en la tanda de viernes.
 */
export function planJsonSchema(dias: number[], momentos: Momento[]): Schema {
  return objeto({
    comidas: {
      type: 'array',
      items: objeto({
        dia: { type: 'integer', enum: dias },
        momento: { type: 'string', enum: momentos },
        titulo: texto,
        descripcion: texto,
        ingredientes: {
          type: 'array',
          items: objeto({
            nombre: texto,
            cantidad: { type: 'number' },
            unidad: { type: 'string', enum: [...UNIDADES_PLAN] },
          }),
        },
        calorias: entero,
        proteinasG: entero,
        carbohidratosG: entero,
        grasasG: entero,
        tiempoMinutos: entero,
      }),
    },
  });
}
