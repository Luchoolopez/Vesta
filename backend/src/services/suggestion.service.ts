import { Op, literal } from 'sequelize';
import { PantryItem, Product, Location, ShoppingListItem } from '../models/index.js';

/** Días de anticipación con los que un producto entra como "por vencer". */
export const DIAS_POR_VENCER = 7;

export type MotivoSugerencia = 'por_vencer' | 'stock_bajo';

export interface Sugerencia {
  productId: number;
  nombre: string;
  unidad: string;
  motivo: MotivoSugerencia;
  /** Cuánto conviene comprar para volver al mínimo (al menos 1). */
  cantidadSugerida: number;
  cantidad: number;
  cantidadMinima: number;
  fechaVencimiento: string | null;
  location: { id: number; nombre: string; icono: string } | null;
}

/** `YYYY-MM-DD` de hoy más `dias`, que es como guarda las fechas el DATEONLY. */
function fechaEn(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

/**
 * Arma la tarjeta de sugerencias: qué productos conviene comprar, sin
 * materializar filas.
 *
 * Es un cálculo al vuelo a propósito. Vencer es algo que pasa **con el tiempo**,
 * no cuando alguien toca la despensa: si la sugerencia fuera una fila creada por
 * un hook de escritura, un producto que vence mañana no aparecería hasta que
 * alguien editara su stock. Calculando al leer, la lista siempre está al día sin
 * necesidad de un cron.
 *
 * Dos motivos, con `por_vencer` ganando cuando aplican los dos (es el que tiene
 * fecha límite). El umbral de stock es estricto (`<`): estar justo en el mínimo
 * ya está bien, y con `<=` un producto parado en su mínimo quedaba sugerido para
 * siempre.
 */
export async function list(householdId: number): Promise<Sugerencia[]> {
  const items = await PantryItem.findAll({
    where: {
      householdId,
      [Op.or]: [
        literal('cantidad < cantidad_minima'),
        // Desde hoy hacia adelante: lo ya vencido no es "por vencer", y si no
        // se acota por abajo un producto vencido hace meses queda sugerido
        // para siempre.
        { fechaVencimiento: { [Op.between]: [fechaEn(0), fechaEn(DIAS_POR_VENCER)] } },
      ],
    },
    include: [
      {
        model: Product,
        as: 'product',
        required: true,
        include: [{ model: Location, as: 'location', attributes: ['id', 'nombre', 'icono'] }],
      },
    ],
  });

  if (items.length === 0) return [];

  // Lo que ya está pendiente en alguna lista no se vuelve a sugerir, o el mismo
  // producto aparecería dos veces en pantalla.
  const yaEnLista = await ShoppingListItem.findAll({
    where: {
      householdId,
      comprado: false,
      productId: { [Op.in]: items.map((i) => i.productId) },
    },
    attributes: ['productId'],
  });
  const pendientes = new Set(yaEnLista.map((i) => i.productId));

  const hasta = fechaEn(DIAS_POR_VENCER);

  return items
    .filter((item) => !pendientes.has(item.productId))
    .map((item): Sugerencia => {
      const porVencer = item.fechaVencimiento !== null && item.fechaVencimiento <= hasta;
      const product = item.product!;

      return {
        productId: item.productId,
        nombre: product.nombre,
        unidad: product.unidad,
        motivo: porVencer ? 'por_vencer' : 'stock_bajo',
        cantidadSugerida: Math.max(1, Math.ceil(item.cantidadMinima - item.cantidad)),
        cantidad: item.cantidad,
        cantidadMinima: item.cantidadMinima,
        fechaVencimiento: item.fechaVencimiento ?? null,
        location: product.location
          ? {
              id: product.location.id,
              nombre: product.location.nombre,
              icono: product.location.icono,
            }
          : null,
      };
    })
    .sort((a, b) => {
      // Lo que vence primero va arriba; después el stock bajo.
      if (a.motivo !== b.motivo) return a.motivo === 'por_vencer' ? -1 : 1;
      if (a.motivo === 'por_vencer') {
        return (a.fechaVencimiento ?? '').localeCompare(b.fechaVencimiento ?? '');
      }
      return a.nombre.localeCompare(b.nombre);
    });
}
