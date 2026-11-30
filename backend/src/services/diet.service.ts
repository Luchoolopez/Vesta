import { Op } from 'sequelize';
import {
  sequelize,
  ConsumptionLog,
  PantryItem,
  Product,
  MealPlan,
  MealPlanMeal,
  NutritionProfile,
  ShoppingList,
  ShoppingListItem,
} from '../models/index.js';
import {
  MOMENTOS,
  type DescuentoStock,
  type IngredientePlan,
  type Momento,
} from '../models/MealPlanMeal.model.js';
import { AppError } from '../utils/app.error.js';
import { hoy } from '../utils/fecha.handle.js';
import { calcularObjetivo } from '../utils/nutricion.js';
import {
  buscarEnDespensa,
  claveIngrediente,
  convertirAUnidadDeStock,
  esBasico,
  estaEnDespensa,
} from '../utils/ingredientes.js';
import * as actividad from './activity.service.js';
import { registrarDesdePerfil } from './weight.service.js';
import type {
  AddPlanShoppingInput,
  NutritionProfileInput,
  SwapMealInput,
  UpdateMealInput,
} from '../validations/diet.validation.js';
import * as ai from './ai.service.js';
import { pantryNames } from './recipe.service.js';

/** Tope de productos de la despensa que se mandan a la IA como contexto. */
const MAX_DESPENSA_IA = 60;

// ===== Fechas =====

/** Lunes de la semana de `fecha` (`YYYY-MM-DD`). */
export function lunesDe(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d));
  // getUTCDay: 0 = domingo. Se lleva a 0 = lunes.
  const desdeLunes = (dia.getUTCDay() + 6) % 7;
  dia.setUTCDate(dia.getUTCDate() - desdeLunes);
  return dia.toISOString().slice(0, 10);
}

/** 0 = lunes … 6 = domingo, para `fecha`. */
function indiceDia(fecha: string): number {
  const [a, m, d] = fecha.split('-').map(Number);
  return (new Date(Date.UTC(a, m - 1, d)).getUTCDay() + 6) % 7;
}

/** Días entre dos fechas `YYYY-MM-DD` (b - a). */
function diasEntre(a: string, b: string): number {
  const utc = (f: string) => {
    const [y, m, d] = f.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(b) - utc(a)) / 86_400_000);
}

/**
 * Semana para la que se arma un plan nuevo.
 *
 * De lunes a viernes, la semana en curso. Sábado y domingo, la que viene: quien
 * arma el plan el finde está planificando la próxima semana (y hace las compras
 * antes), y un plan de la semana que termina hoy no le sirve para nada.
 */
export function semanaParaGenerar(fecha: string): string {
  const lunes = lunesDe(fecha);
  if (indiceDia(fecha) < 5) return lunes;
  const [a, m, d] = lunes.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + 7)).toISOString().slice(0, 10);
}

// ===== Perfil =====

function conCalculo(perfil: NutritionProfile) {
  return { ...perfil.toJSON(), calculo: calcularObjetivo(perfil) };
}

export async function getProfile(userId: number) {
  const perfil = await NutritionProfile.findOne({ where: { userId } });
  return perfil ? conCalculo(perfil) : null;
}

/** Crea o actualiza el perfil y recalcula las calorías objetivo. */
export async function saveProfile(userId: number, input: NutritionProfileInput) {
  const { calorias } = calcularObjetivo(input);
  const datos = {
    ...input,
    noLeGustan: input.noLeGustan ?? [],
    restricciones: input.restricciones ?? [],
    porciones: input.porciones ?? 1,
    caloriasObjetivo: calorias,
  };

  const existente = await NutritionProfile.findOne({ where: { userId } });
  const perfil = existente
    ? await existente.update(datos)
    : await NutritionProfile.create({ userId, ...datos });

  // El peso del cuestionario es el primer punto del gráfico de seguimiento.
  await registrarDesdePerfil(userId, perfil.pesoKg);

  return conCalculo(perfil);
}

// ===== Cantidades =====

const redondeo = (n: number) => Math.round(n * 10) / 10;

/** "600 g", "1,2 kg", "3 unidades", "2 cda". */
export function formatearCantidad(cantidad: number, unidad: string): string {
  const num = (n: number) => String(redondeo(n)).replace('.', ',');
  if (unidad === 'g') return cantidad >= 1000 ? `${num(cantidad / 1000)} kg` : `${Math.round(cantidad)} g`;
  if (unidad === 'ml') return cantidad >= 1000 ? `${num(cantidad / 1000)} l` : `${Math.round(cantidad)} ml`;
  if (unidad === 'unidad') {
    const n = Math.ceil(cantidad);
    return `${n} ${n === 1 ? 'unidad' : 'unidades'}`;
  }
  // Cucharadas y tazas se redondean hacia arriba: "10,7 cda" no ayuda en el súper.
  if (unidad === 'taza') return `${num(Math.ceil(cantidad * 2) / 2)} taza${cantidad > 1 ? 's' : ''}`;
  return `${Math.ceil(cantidad)} ${unidad}`;
}

/** Para cuántas personas cocina (1 si todavía no hay perfil). */
async function porcionesDe(userId: number): Promise<number> {
  const perfil = await NutritionProfile.findOne({ where: { userId }, attributes: ['porciones'] });
  return perfil?.porciones ?? 1;
}

/**
 * Las comidas se generan para 1 porción (así las calorías son las de la
 * persona). Para cocinar para más, se multiplican las cantidades al leer: cambiar
 * las porciones del perfil no obliga a rearmar el plan.
 */
function escalar(ingredientes: IngredientePlan[], porciones: number): IngredientePlan[] {
  if (porciones === 1) return ingredientes;
  return ingredientes.map((i) => ({ ...i, cantidad: i.cantidad * porciones }));
}

function detallarIngredientes(ingredientes: IngredientePlan[], despensa: string[]) {
  return ingredientes.map((ing) => ({
    ...ing,
    cantidadTexto: formatearCantidad(ing.cantidad, ing.unidad),
    // Los básicos (sal, agua) cuentan como disponibles: nadie va a comprarlos.
    disponible: esBasico(ing.nombre) || estaEnDespensa(ing.nombre, despensa),
  }));
}

// ===== Plan =====

const ordenMomento = (m: Momento) => MOMENTOS.indexOf(m);

function ordenarComidas(comidas: MealPlanMeal[]): MealPlanMeal[] {
  return [...comidas].sort((a, b) => a.dia - b.dia || ordenMomento(a.momento) - ordenMomento(b.momento));
}

async function ultimoPlan(userId: number) {
  return MealPlan.findOne({
    where: { userId },
    order: [['id', 'DESC']],
    include: [{ model: MealPlanMeal, as: 'comidas' }],
  });
}

/**
 * El plan de la persona con el estado de cada comida contra la despensa.
 *
 * La disponibilidad se calcula al leer (no se guarda), igual que en recetas:
 * el stock cambia todo el tiempo y un dato guardado quedaría viejo.
 */
export async function getPlan(userId: number, householdId: number) {
  const plan = await ultimoPlan(userId);
  if (!plan) return null;

  const [despensa, porciones] = await Promise.all([pantryNames(householdId), porcionesDe(userId)]);
  const fechaHoy = hoy();
  // Desde el lunes del plan: negativo si todavía no empezó, 7+ si ya terminó.
  const diaDelPlan = diasEntre(plan.semanaInicio, fechaHoy);

  const faltantes = new Set<string>();
  const comidas = ordenarComidas(plan.comidas ?? []).map((c) => {
    const detalle = detallarIngredientes(c.ingredientes, despensa);
    const faltan = detalle.filter((d) => !d.disponible);
    faltan.forEach((d) => faltantes.add(claveIngrediente(d.nombre)));

    return {
      id: c.id,
      dia: c.dia,
      momento: c.momento,
      titulo: c.titulo,
      descripcion: c.descripcion,
      calorias: c.calorias,
      proteinasG: c.proteinasG,
      carbohidratosG: c.carbohidratosG,
      grasasG: c.grasasG,
      tiempoMinutos: c.tiempoMinutos,
      completada: c.completada,
      ingredientesTotal: detalle.length,
      ingredientesFaltantes: faltan.length,
    };
  });

  return {
    id: plan.id,
    semanaInicio: plan.semanaInicio,
    caloriasObjetivo: plan.caloriasObjetivo,
    /** Para cuántas personas se cocina (las calorías son por persona). */
    porciones,
    /** false si el plan ya terminó: la app ofrece armar uno nuevo. */
    vigente: diaDelPlan < 7,
    /** Índice del día de hoy dentro del plan; null si no está en curso. */
    hoy: diaDelPlan >= 0 && diaDelPlan < 7 ? diaDelPlan : null,
    /** Ingredientes distintos que faltan para toda la semana. */
    faltantes: faltantes.size,
    comidas,
  };
}

/**
 * Arma un plan nuevo con la IA y reemplaza el anterior.
 *
 * Se borra el viejo recién cuando el nuevo ya llegó bien: si la IA falla, la
 * persona sigue teniendo su plan de antes.
 */
export async function generatePlan(userId: number, householdId: number) {
  const perfil = await NutritionProfile.findOne({ where: { userId } });
  if (!perfil) {
    throw AppError.badRequest('Primero completá tu perfil para poder armar el plan');
  }

  const calculo = calcularObjetivo(perfil);
  const momentos: Momento[] =
    perfil.comidasPorDia === 4
      ? ['desayuno', 'almuerzo', 'merienda', 'cena']
      : ['desayuno', 'almuerzo', 'cena'];

  const despensa = (await pantryNames(householdId)).slice(0, MAX_DESPENSA_IA);

  const comidas = await ai.generateMealPlan({
    objetivo: calculo.objetivoAplicado,
    calorias: calculo.calorias,
    proteinasG: calculo.proteinasG,
    momentos,
    noLeGustan: perfil.noLeGustan,
    restricciones: perfil.restricciones,
    despensa,
  });

  await sequelize.transaction(async (transaction) => {
    await MealPlan.destroy({ where: { userId }, transaction });

    const plan = await MealPlan.create(
      { userId, semanaInicio: semanaParaGenerar(hoy()), caloriasObjetivo: calculo.calorias },
      { transaction },
    );

    await MealPlanMeal.bulkCreate(
      comidas.map((c) => ({
        planId: plan.id,
        dia: c.dia,
        momento: c.momento,
        titulo: c.titulo,
        descripcion: c.descripcion ?? null,
        ingredientes: c.ingredientes,
        calorias: c.calorias,
        proteinasG: c.proteinasG,
        carbohidratosG: c.carbohidratosG,
        grasasG: c.grasasG,
        tiempoMinutos: c.tiempoMinutos,
      })),
      { transaction },
    );
  });

  return getPlan(userId, householdId);
}

// ===== Comidas =====

/** Una comida, solo si es de un plan de esta persona. */
async function findOwnedMeal(userId: number, id: number): Promise<MealPlanMeal> {
  const comida = await MealPlanMeal.findOne({
    where: { id },
    include: [{ model: MealPlan, as: 'plan', where: { userId }, attributes: [] }],
  });
  if (!comida) throw AppError.notFound('Comida no encontrada');
  return comida;
}

async function detalleComida(comida: MealPlanMeal, householdId: number, porciones: number) {
  const despensa = await pantryNames(householdId);
  // `descontado` es interno (ids para deshacer): no viaja a la app.
  const { ingredientes, descontado, ...resto } = comida.toJSON();
  // `pasosPorciones` también es interno: la app recibe `porciones` directo.
  delete (resto as { pasosPorciones?: unknown }).pasosPorciones;
  return {
    ...resto,
    porciones,
    ingredientes: detallarIngredientes(escalar(ingredientes, porciones), despensa),
  };
}

export async function getMeal(userId: number, householdId: number, id: number) {
  const [comida, porciones] = await Promise.all([findOwnedMeal(userId, id), porcionesDe(userId)]);
  return detalleComida(comida, householdId, porciones);
}

/**
 * Completa la receta de una comida pidiéndole los pasos a la IA.
 * Si ya los tenía, no vuelve a gastar un pedido.
 */
export async function generateMealSteps(userId: number, householdId: number, id: number) {
  const [comida, porciones] = await Promise.all([findOwnedMeal(userId, id), porcionesDe(userId)]);

  // Se vuelve a pedir si cambiaron las porciones: los pasos nombran cantidades.
  const escritosPara = comida.pasosPorciones ?? 1;
  if (!comida.pasos?.length || escritosPara !== porciones) {
    const pasos = await ai.generateMealSteps({
      titulo: comida.titulo,
      ingredientes: escalar(comida.ingredientes, porciones),
      porciones,
    });
    await comida.update({ pasos, pasosPorciones: porciones });
  }

  return detalleComida(comida, householdId, porciones);
}

/** Qué pasó con la Alacena al marcar (o desmarcar) una comida. */
export interface MovimientoStock {
  accion: 'descontado' | 'devuelto' | 'ninguno';
  /** Lo que se descontó o devolvió, para mostrárselo a la persona. */
  productos: { nombre: string; cantidadTexto: string }[];
  /**
   * Ingredientes que están en la Alacena pero no se pudieron descontar solos
   * (ej. arroz cargado "por paquete": no sabemos cuánto trae).
   */
  revisar: string[];
}

const redondear2 = (n: number) => Math.round(n * 100) / 100;

const PLURAL_STOCK: Record<string, string> = {
  unidad: 'unidades',
  litro: 'litros',
  docena: 'docenas',
  paquete: 'paquetes',
  lata: 'latas',
  botella: 'botellas',
  caja: 'cajas',
};

/** "2 unidades", "0,15 kg", "1 docena". */
function textoStock(cantidad: number, unidad: string): string {
  const numero = String(redondear2(cantidad)).replace('.', ',');
  const plural = cantidad !== 1 && PLURAL_STOCK[unidad] ? PLURAL_STOCK[unidad] : unidad;
  return `${numero} ${plural}`;
}

/**
 * Seguimiento: marca la comida como hecha (o lo deshace) y mueve la Alacena.
 *
 * - **Marcar**: descuenta lo que usa la receta de los productos que haya en la
 *   despensa del hogar, convirtiendo unidades cuando se puede (200 g contra un
 *   stock en kg). Lo que no se puede convertir con certeza (ej. gramos contra
 *   "paquetes") no se toca: vuelve en `revisar` para que la persona lo ajuste.
 *   Nunca deja stock negativo.
 * - **Desmarcar**: devuelve exactamente lo que se había descontado y borra los
 *   registros de consumo, para que la predicción no cuente un consumo que no fue.
 *
 * Todo en una transacción. El historial del hogar se escribe después: es un
 * registro, no parte de la operación (ver activity.service).
 */
export async function updateMeal(
  userId: number,
  householdId: number,
  id: number,
  input: UpdateMealInput,
) {
  const [comida, porciones] = await Promise.all([findOwnedMeal(userId, id), porcionesDe(userId)]);

  // Marcar dos veces no descuenta dos veces.
  if (input.completada === comida.completada) {
    const sinCambios: MovimientoStock = { accion: 'ninguno', productos: [], revisar: [] };
    return { ...(await detalleComida(comida, householdId, porciones)), stock: sinCambios };
  }

  const movimiento = input.completada
    ? await descontarComida(comida, householdId, porciones)
    : await devolverComida(comida, householdId);

  for (const p of movimiento.registros) {
    await actividad.registrar({
      householdId,
      userId,
      accion: movimiento.stock.accion === 'descontado' ? 'stock_consumido' : 'stock_repuesto',
      objeto: p.nombre,
      cantidad: p.cantidad,
    });
  }

  return { ...(await detalleComida(comida, householdId, porciones)), stock: movimiento.stock };
}

async function descontarComida(comida: MealPlanMeal, householdId: number, porciones: number) {
  return sequelize.transaction(async (transaction) => {
    const items = await PantryItem.findAll({
      where: { householdId },
      include: [{ model: Product, as: 'product', attributes: ['nombre', 'unidad'] }],
      // Con stock primero: si hay dos productos que calzan, se usa el que tiene.
      order: [['cantidad', 'DESC']],
      transaction,
    });
    const candidatos = items
      .filter((i) => i.product)
      .map((i) => ({ nombre: i.product!.nombre, unidad: i.product!.unidad as string, item: i }));

    const descontado: DescuentoStock[] = [];
    const revisar = new Set<string>();

    // Se cocinó para todos: se descuenta lo de todas las porciones.
    for (const ing of escalar(comida.ingredientes, porciones)) {
      if (esBasico(ing.nombre)) continue;
      const match = buscarEnDespensa(ing.nombre, candidatos);
      // No lo tiene (o ya está en 0): no hay nada que descontar.
      if (!match || match.item.cantidad <= 0) continue;

      const convertido = convertirAUnidadDeStock(ing.cantidad, ing.unidad, match.unidad);
      if (convertido === null) {
        revisar.add(match.nombre);
        continue;
      }

      const cantidad = redondear2(Math.min(convertido, match.item.cantidad));
      if (cantidad <= 0) continue;

      match.item.cantidad = redondear2(match.item.cantidad - cantidad);
      await match.item.save({ transaction });
      const log = await ConsumptionLog.create(
        { householdId, productId: match.item.productId, cantidad },
        { transaction },
      );
      descontado.push({
        pantryItemId: match.item.id,
        cantidad,
        nombre: match.nombre,
        consumptionLogId: log.id,
      });
    }

    await comida.update(
      { completada: true, descontado: descontado.length ? descontado : null },
      { transaction },
    );

    const unidadDe = new Map(candidatos.map((c) => [c.item.id, c.unidad]));
    const stock: MovimientoStock = {
      accion: descontado.length ? 'descontado' : 'ninguno',
      productos: descontado.map((d) => ({
        nombre: d.nombre,
        cantidadTexto: textoStock(d.cantidad, unidadDe.get(d.pantryItemId) ?? 'unidad'),
      })),
      revisar: [...revisar],
    };
    return { stock, registros: descontado };
  });
}

async function devolverComida(comida: MealPlanMeal, householdId: number) {
  return sequelize.transaction(async (transaction) => {
    const devueltos: { nombre: string; cantidad: number; unidad: string }[] = [];

    for (const d of comida.descontado ?? []) {
      // Solo si sigue siendo de este hogar: pudo haberse cambiado de hogar o
      // haberse borrado el producto en el medio.
      const item = await PantryItem.findOne({
        where: { id: d.pantryItemId, householdId },
        include: [{ model: Product, as: 'product', attributes: ['unidad'] }],
        transaction,
      });
      if (!item) continue;

      item.cantidad = redondear2(item.cantidad + d.cantidad);
      await item.save({ transaction });
      if (d.consumptionLogId) {
        await ConsumptionLog.destroy({
          where: { id: d.consumptionLogId, householdId },
          transaction,
        });
      }
      devueltos.push({
        nombre: d.nombre,
        cantidad: d.cantidad,
        unidad: item.product?.unidad ?? 'unidad',
      });
    }

    await comida.update({ completada: false, descontado: null }, { transaction });

    const stock: MovimientoStock = {
      accion: devueltos.length ? 'devuelto' : 'ninguno',
      productos: devueltos.map((d) => ({
        nombre: d.nombre,
        cantidadTexto: textoStock(d.cantidad, d.unidad),
      })),
      revisar: [],
    };
    return { stock, registros: devueltos };
  });
}

// ===== Compras =====

export interface FaltantePlan {
  /** Nombre para mostrar (el primero con el que apareció en el plan). */
  nombre: string;
  /** Total de la semana: "600 g", "8 unidades" (o varias unidades sumadas). */
  cantidadTexto: string;
  /** En cuántas comidas se usa. */
  comidas: number;
  /** true si ya está pendiente en alguna lista de compras. */
  enLista: boolean;
  /** Texto con el que se agrega a la lista ("Pechuga de pollo (600 g)"). */
  textoLista: string;
}

/**
 * Qué hay que comprar para cumplir el plan.
 *
 * Suma las cantidades de cada ingrediente en toda la semana (agrupando
 * singular/plural y por unidad) y descarta lo que ya está en la despensa. Lo que
 * ya está anotado en una lista se devuelve marcado para que la app no lo ofrezca
 * dos veces.
 */
export async function getShopping(userId: number, householdId: number) {
  const plan = await ultimoPlan(userId);
  if (!plan) throw AppError.notFound('Todavía no tenés un plan armado');

  const [despensa, pendientes, porciones] = await Promise.all([
    pantryNames(householdId),
    ShoppingListItem.findAll({
      where: { householdId, comprado: false },
      attributes: ['nombre'],
    }),
    porcionesDe(userId),
  ]);
  // Los ítems que agrega el plan llevan la cantidad entre paréntesis.
  const nombresPendientes = pendientes.map((p) => p.nombre.replace(/\s*\(.*\)\s*$/, ''));

  const grupos = new Map<
    string,
    { nombre: string; porUnidad: Map<string, number>; comidas: number }
  >();

  for (const comida of plan.comidas ?? []) {
    for (const ing of escalar(comida.ingredientes, porciones)) {
      if (esBasico(ing.nombre) || estaEnDespensa(ing.nombre, despensa)) continue;

      const clave = claveIngrediente(ing.nombre);
      const grupo = grupos.get(clave) ?? { nombre: ing.nombre, porUnidad: new Map(), comidas: 0 };
      grupo.porUnidad.set(ing.unidad, (grupo.porUnidad.get(ing.unidad) ?? 0) + ing.cantidad);
      grupo.comidas += 1;
      grupos.set(clave, grupo);
    }
  }

  const faltantes: FaltantePlan[] = [...grupos.values()]
    .map((g) => {
      // Cucharaditas y cucharadas juntas se suman como cucharadas (3 cdita = 1 cda).
      const cditas = g.porUnidad.get('cdita');
      if (cditas !== undefined && g.porUnidad.has('cda')) {
        g.porUnidad.set('cda', (g.porUnidad.get('cda') ?? 0) + cditas / 3);
        g.porUnidad.delete('cdita');
      }
      const cantidadTexto = [...g.porUnidad.entries()]
        .map(([unidad, cantidad]) => formatearCantidad(cantidad, unidad))
        .join(' + ');
      return {
        nombre: g.nombre,
        cantidadTexto,
        comidas: g.comidas,
        enLista: estaEnDespensa(g.nombre, nombresPendientes),
        textoLista: `${g.nombre} (${cantidadTexto})`.slice(0, 120),
      };
    })
    // Lo que más se usa primero: es lo más importante de no olvidarse.
    .sort((a, b) => b.comidas - a.comidas || a.nombre.localeCompare(b.nombre));

  return { faltantes, porciones };
}

/**
 * Pasa a una lista los ingredientes elegidos. Se saltean los que ya estaban
 * pendientes en esa lista, para que tocar dos veces no duplique nada.
 */
export async function addShopping(householdId: number, input: AddPlanShoppingInput) {
  const lista = await ShoppingList.findOne({ where: { id: input.listId, householdId } });
  if (!lista) throw AppError.notFound('Lista no encontrada');

  const yaEstan = await ShoppingListItem.findAll({
    where: { householdId, listId: lista.id, comprado: false, nombre: { [Op.in]: input.nombres } },
    attributes: ['nombre'],
  });
  const repetidos = new Set(yaEstan.map((i) => i.nombre));
  const nuevos = [...new Set(input.nombres)].filter((n) => !repetidos.has(n));

  await ShoppingListItem.bulkCreate(
    nuevos.map((nombre) => ({
      householdId,
      listId: lista.id,
      productId: null,
      locationId: null,
      nombre,
      cantidad: 1,
      comprado: false,
      origen: 'manual' as const,
    })),
  );

  return { agregados: nuevos.length, lista: { id: lista.id, nombre: lista.nombre } };
}

// ===== Cambiar una comida =====

/**
 * Reemplaza una comida del plan por otra que pide a la IA, en el mismo día y
 * momento y con las mismas calorías, así el resto de la semana no se toca.
 *
 * Queda con el mismo id (la pantalla de detalle sigue apuntando a ella) y sin
 * receta: los pasos se piden de nuevo al abrirla. No se puede cambiar una
 * comida ya marcada como hecha: ya se descontó de la Alacena lo que usaba.
 */
export async function swapMeal(
  userId: number,
  householdId: number,
  id: number,
  input: SwapMealInput,
) {
  const [comida, perfil] = await Promise.all([
    findOwnedMeal(userId, id),
    NutritionProfile.findOne({ where: { userId } }),
  ]);
  if (!perfil) throw AppError.badRequest('Primero completá tu perfil');
  if (comida.completada) {
    throw AppError.badRequest('Ya marcaste esta comida como hecha. Destildala para poder cambiarla.');
  }

  const [hermanas, despensa] = await Promise.all([
    MealPlanMeal.findAll({ where: { planId: comida.planId }, attributes: ['id', 'titulo'] }),
    pantryNames(householdId),
  ]);

  const nueva = await ai.generateMealSwap({
    dia: comida.dia,
    momento: comida.momento,
    titulo: comida.titulo,
    calorias: comida.calorias,
    proteinasG: comida.proteinasG,
    otrosPlatos: hermanas.filter((h) => h.id !== comida.id).map((h) => h.titulo),
    noLeGustan: perfil.noLeGustan,
    restricciones: perfil.restricciones,
    despensa: despensa.slice(0, MAX_DESPENSA_IA),
    preferencia: input.preferencia ?? 'distinta',
  });

  await comida.update({
    titulo: nueva.titulo,
    descripcion: nueva.descripcion ?? null,
    ingredientes: nueva.ingredientes,
    calorias: nueva.calorias,
    proteinasG: nueva.proteinasG,
    carbohidratosG: nueva.carbohidratosG,
    grasasG: nueva.grasasG,
    tiempoMinutos: nueva.tiempoMinutos,
    pasos: null,
    pasosPorciones: null,
  });

  return detalleComida(comida, householdId, perfil.porciones ?? 1);
}
