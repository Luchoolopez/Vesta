import type { Transaction } from 'sequelize';
import { sequelize, Location, PantryItem, Product } from '../models/index.js';
import { UNIDADES, type Unidad } from '../models/Product.model.js';
import * as ai from './ai.service.js';
import { AppError } from '../utils/app.error.js';
import type { ConfirmItemInput, ConfirmReceiptInput } from '../validations/receipt.validation.js';

/** Qué va a pasar con el producto cuando se confirme el recibo. */
export type AccionRecibo = 'reponer' | 'agregar';

export interface ItemDetectado {
  nombre: string;
  cantidad: number;
  unidad: Unidad;
  /** Producto del catálogo con el que matcheó, si lo hubo. */
  productId: number | null;
  locationId: number | null;
  /** `reponer` si ya está en la despensa; `agregar` si es nuevo ahí. */
  accion: AccionRecibo;
  /** Cuánto hay hoy en la despensa (solo cuando se repone). */
  cantidadActual: number | null;
}

/**
 * Normaliza un nombre para comparar: sin acentos, sin mayúsculas y sin signos.
 * "Leche Entera 1L" y "leche entera 1 l" tienen que caer en lo mismo.
 */
function normalizar(nombre: string): string {
  return nombre
    .normalize('NFD')
    // Marcas diacríticas sueltas que deja NFD (la tilde de "é", la ñ, etc.).
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Gemini a veces devuelve variantes ("litros", "u", "kilo"): las mapeamos. */
const ALIAS_UNIDAD: Record<string, Unidad> = {
  u: 'unidad',
  un: 'unidad',
  unidades: 'unidad',
  paquetes: 'paquete',
  paq: 'paquete',
  latas: 'lata',
  kilo: 'kg',
  kilos: 'kg',
  kilogramo: 'kg',
  kilogramos: 'kg',
  gr: 'g',
  gramo: 'g',
  gramos: 'g',
  l: 'litro',
  lt: 'litro',
  lts: 'litro',
  litros: 'litro',
  mililitro: 'ml',
  mililitros: 'ml',
  botellas: 'botella',
  cajas: 'caja',
  docenas: 'docena',
};

function normalizarUnidad(unidad: string): Unidad {
  const limpia = normalizar(unidad);
  if ((UNIDADES as readonly string[]).includes(limpia)) return limpia as Unidad;
  return ALIAS_UNIDAD[limpia] ?? 'unidad';
}

function palabras(nombre: string): string[] {
  return normalizar(nombre).split(' ').filter(Boolean);
}

/**
 * Busca en el catálogo del hogar un producto que sea "el mismo" que leyó la IA.
 *
 * Primero exacto y después por **palabras**: el nombre más corto tiene que estar
 * entero dentro del más largo, en cualquier orden. Comparar substrings no
 * alcanzaba: la IA agrega la marca ("Leche entera 1L" contra "Leche entera La
 * Serenísima 1L") y esas palabras del medio rompían la coincidencia.
 *
 * Comparar palabras completas también evita el falso positivo clásico: "sal" no
 * matchea "salsa de tomate", porque ahí "salsa" es otra palabra.
 *
 * Si hay varios candidatos gana el que comparte más palabras, para que "Leche
 * entera 1L" no se lleve un producto que se llama solo "Leche".
 */
function buscarEnCatalogo(nombreLeido: string, catalogo: Product[]): Product | null {
  const leido = normalizar(nombreLeido);

  const exacto = catalogo.find((p) => normalizar(p.nombre) === leido);
  if (exacto) return exacto;

  const palabrasLeidas = palabras(nombreLeido);
  let mejor: { producto: Product; puntaje: number } | null = null;

  for (const producto of catalogo) {
    const palabrasProducto = palabras(producto.nombre);
    if (palabrasProducto.length === 0) continue;

    const [corto, largo] =
      palabrasProducto.length <= palabrasLeidas.length
        ? [palabrasProducto, palabrasLeidas]
        : [palabrasLeidas, palabrasProducto];

    // Una sola palabra muy corta ("de", "kg") no alcanza para afirmar que es
    // el mismo producto.
    if (corto.length === 1 && corto[0].length < 3) continue;

    const entra = corto.every((palabra) => largo.includes(palabra));
    if (entra && corto.length > (mejor?.puntaje ?? 0)) {
      mejor = { producto, puntaje: corto.length };
    }
  }

  return mejor?.producto ?? null;
}

/**
 * Lee las fotos con la IA y arma la lista para revisar.
 *
 * No toca la base: acá solo se propone. Recién `confirm` impacta la despensa,
 * porque la IA se puede equivocar leyendo un ticket arrugado y la persona tiene
 * que poder corregir antes.
 */
export async function scan(householdId: number, imagenes: string[]): Promise<ItemDetectado[]> {
  const leidos = await ai.readReceipt(imagenes.map(aImagenInline));
  if (leidos.length === 0) return [];

  const catalogo = await Product.findAll({ where: { householdId } });
  const enDespensa = await PantryItem.findAll({ where: { householdId } });
  const porProducto = new Map(enDespensa.map((i) => [i.productId, i]));

  return leidos.map((leido) => {
    const producto = buscarEnCatalogo(leido.nombre, catalogo);
    const item = producto ? porProducto.get(producto.id) : undefined;

    return {
      // Si matcheó, se muestra el nombre del catálogo: es el que la persona eligió.
      nombre: producto?.nombre ?? leido.nombre,
      cantidad: leido.cantidad,
      unidad: producto?.unidad ?? normalizarUnidad(leido.unidad),
      productId: producto?.id ?? null,
      locationId: producto?.locationId ?? null,
      accion: item ? 'reponer' : 'agregar',
      cantidadActual: item?.cantidad ?? null,
    };
  });
}

/** Convierte lo que manda la app (data URL o base64 pelado) al formato de Gemini. */
function aImagenInline(imagen: string): ai.ImagenInline {
  const match = /^data:(image\/[a-z+]+);base64,(.+)$/is.exec(imagen);
  if (match) return { mimeType: match[1].toLowerCase(), data: match[2] };
  return { mimeType: 'image/jpeg', data: imagen };
}

export interface ResultadoConfirmacion {
  repuestos: number;
  agregados: number;
  productosCreados: number;
}

/**
 * Impacta el recibo ya revisado en la despensa, todo o nada.
 *
 * Por cada ítem:
 *  - ya está en la despensa  → le suma la cantidad comprada (reponer);
 *  - está en el catálogo pero no en la despensa → crea el ítem de despensa;
 *  - no existe en ningún lado → crea el producto y después el ítem.
 */
export async function confirm(
  householdId: number,
  input: ConfirmReceiptInput,
): Promise<ResultadoConfirmacion> {
  return sequelize.transaction(async (t) => {
    const resultado: ResultadoConfirmacion = { repuestos: 0, agregados: 0, productosCreados: 0 };

    for (const item of input.items) {
      const producto = await resolverProducto(householdId, item, t, resultado);

      const existente = await PantryItem.findOne({
        where: { householdId, productId: producto.id },
        transaction: t,
      });

      if (existente) {
        await existente.update(
          {
            cantidad: existente.cantidad + item.cantidad,
            // La fecha solo se pisa si vino una: lo que se acaba de comprar
            // vence después que lo que ya estaba, y esa es la que importa.
            ...(item.fechaVencimiento !== undefined && item.fechaVencimiento !== null
              ? { fechaVencimiento: item.fechaVencimiento }
              : {}),
          },
          { transaction: t },
        );
        resultado.repuestos += 1;
      } else {
        await PantryItem.create(
          {
            householdId,
            productId: producto.id,
            cantidad: item.cantidad,
            // Sin mínimo: el recibo no sabe cuánto querés tener siempre en casa.
            cantidadMinima: 0,
            fechaVencimiento: item.fechaVencimiento ?? null,
          },
          { transaction: t },
        );
        resultado.agregados += 1;
      }
    }

    return resultado;
  });
}

/** Devuelve el producto del ítem, creándolo si el recibo trajo algo nuevo. */
async function resolverProducto(
  householdId: number,
  item: ConfirmItemInput,
  t: Transaction,
  resultado: ResultadoConfirmacion,
): Promise<Product> {
  if (item.productId) {
    const producto = await Product.findOne({
      where: { id: item.productId, householdId },
      transaction: t,
    });
    // El id viene del scan, así que si no está es que lo borraron en el medio.
    if (!producto) throw AppError.badRequest(`El producto "${item.nombre}" ya no existe`);

    // Si en la confirmación se cambió el nombre o la ubicación, se guardan: la
    // persona acaba de decir cómo se llama y dónde va.
    const cambios: Partial<{ nombre: string; locationId: number | null }> = {};
    if (item.nombre !== producto.nombre) cambios.nombre = item.nombre;
    if (item.locationId != null && item.locationId !== producto.locationId) {
      cambios.locationId = item.locationId;
    }
    if (Object.keys(cambios).length > 0) await producto.update(cambios, { transaction: t });

    return producto;
  }

  const locationId = item.locationId ?? (await ubicacionPorDefecto(householdId, t));
  const creado = await Product.create(
    { householdId, locationId, nombre: item.nombre, unidad: item.unidad },
    { transaction: t },
  );
  resultado.productosCreados += 1;
  return creado;
}

/** "Otros" si existe; si no, la primera ubicación del hogar. */
async function ubicacionPorDefecto(
  householdId: number,
  t: Transaction,
): Promise<number | null> {
  const ubicaciones = await Location.findAll({
    where: { householdId },
    order: [['orden', 'ASC']],
    transaction: t,
  });
  if (ubicaciones.length === 0) return null;

  const otros = ubicaciones.find((u) => normalizar(u.nombre) === 'otros');
  return (otros ?? ubicaciones[0]).id;
}
