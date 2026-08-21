import * as suggestions from './suggestion.service.js';
import * as recipes from './recipe.service.js';

export type TipoAlerta = 'por_vencer' | 'stock_bajo' | 'receta';

export interface Alerta {
  /** Estable por alerta, para que la lista no se remonte entera al refrescar. */
  id: string;
  tipo: TipoAlerta;
  titulo: string;
  descripcion: string;
}

export interface Alertas {
  alertas: Alerta[];
  tip: string;
}

/**
 * Tips fijos: rotan por día del año, sin llamar a la IA.
 *
 * Podrían generarse con Gemini, pero sería gastar presupuesto y latencia en algo
 * que no depende del hogar. Si algún día se quieren personalizados, el lugar es
 * `ai.service`.
 */
const TIPS = [
  'Guardar los plátanos envueltos en papel film prolonga su vida hasta por 5 días más en tu frutero.',
  'Las papas y las cebollas se pudren más rápido juntas: guardalas separadas y en un lugar oscuro.',
  'El pan dura más en la heladera solo si está bien cerrado; si no, se seca antes que afuera.',
  'Poné adelante lo que vence primero: es la forma más simple de no tirar comida.',
  'Los tomates pierden sabor en la heladera. Dejalos a temperatura ambiente hasta cortarlos.',
  'Congelar en porciones chicas descongela más rápido y evita recongelar lo que sobró.',
  'Las hierbas frescas duran semanas paradas en un vaso con agua, como un ramo.',
] as const;

function tipDelDia(): string {
  const inicio = new Date(new Date().getFullYear(), 0, 0);
  const dia = Math.floor((Date.now() - inicio.getTime()) / 86_400_000);
  return TIPS[dia % TIPS.length];
}

/** "mañana", "hoy" o "el 25 de octubre". */
function cuandoVence(fecha: string): string {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const objetivo = new Date(`${fecha}T00:00:00`);
  const dias = Math.round((objetivo.getTime() - hoy.getTime()) / 86_400_000);

  if (dias <= 0) return 'hoy';
  if (dias === 1) return 'mañana';
  return `en ${dias} días`;
}

/**
 * Arma la pantalla de alertas. No guarda nada: se deriva de la despensa y de las
 * recetas, igual que las sugerencias.
 *
 * Es una vista distinta de los mismos hechos que la tarjeta de sugerencias: allá
 * interesa *qué comprar*, acá *qué está pasando*. Por eso comparten
 * `suggestion.service` en vez de recalcular cada una por su lado.
 */
export async function list(householdId: number): Promise<Alertas> {
  const [pendientes, guardadas] = await Promise.all([
    suggestions.list(householdId),
    recipes.listSaved(householdId),
  ]);

  const alertas: Alerta[] = pendientes.map((s) =>
    s.motivo === 'por_vencer'
      ? {
          id: `vence-${s.productId}`,
          tipo: 'por_vencer',
          titulo: `${s.nombre} por expirar`,
          descripcion: `Caduca ${cuandoVence(s.fechaVencimiento!)}. Usalo antes de que se pierda.`,
        }
      : {
          id: `stock-${s.productId}`,
          tipo: 'stock_bajo',
          // El diseño titula genérico ("Stock mínimo superado"), pero con dos
          // productos bajo el mínimo se repetiría idéntico. Además, poner el
          // nombre como sujeto de un verbo obliga a concordar en número y no
          // sabemos si es singular o plural ("Espinacas Frescas bajó").
          titulo: `${s.nombre} bajo el mínimo`,
          descripcion: `Quedan ${s.cantidad} de un mínimo de ${s.cantidadMinima}. Revisá tus sugerencias de compra.`,
        },
  );

  // Solo avisamos de recetas que se pueden cocinar YA: si falta un ingrediente,
  // el aviso no sirve para decidir qué cenar hoy.
  const cocinable = guardadas.find(
    (r) => r.ingredientes.length > 0 && r.ingredientesDisponibles === r.ingredientes.length,
  );
  if (cocinable) {
    alertas.push({
      id: `receta-${cocinable.id}`,
      tipo: 'receta',
      titulo: 'Nuevas recetas sugeridas',
      descripcion: `Tenés todos los ingredientes para preparar ${cocinable.titulo}.`,
    });
  }

  return { alertas, tip: tipDelDia() };
}
