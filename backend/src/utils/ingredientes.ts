/**
 * Comparación de nombres de ingredientes contra la despensa.
 *
 * Los nombres casi nunca calzan exactos: la receta dice "Tomates" y la despensa
 * "Tomate triturado", o "Pechuga de pollo" contra "Pollo". Se compara por
 * palabras completas (no por substring: si no, "té" matcheaba con "tomate") y
 * tolerando plurales simples.
 */

/** Minúsculas y sin tildes: "Limón" y "limon" son lo mismo. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

function palabras(texto: string): string[] {
  return normalizar(texto)
    .split(/[^a-z0-9ñ]+/)
    .filter(Boolean);
}

/** "tomate" = "tomates", "limon" = "limones". */
function mismaPalabra(a: string, b: string): boolean {
  return a === b || a + 's' === b || b + 's' === a || a + 'es' === b || b + 'es' === a;
}

/** ¿`aguja` aparece como secuencia de palabras seguidas dentro de `pajar`? */
function contiene(pajar: string[], aguja: string[]): boolean {
  if (aguja.length === 0 || aguja.length > pajar.length) return false;
  for (let i = 0; i <= pajar.length - aguja.length; i++) {
    if (aguja.every((p, j) => mismaPalabra(pajar[i + j], p))) return true;
  }
  return false;
}

/** ¿Este ingrediente coincide con algún producto de la despensa? */
export function estaEnDespensa(ingrediente: string, despensa: string[]): boolean {
  const ing = palabras(ingrediente);
  return despensa.some((producto) => {
    const prod = palabras(producto);
    return contiene(ing, prod) || contiene(prod, ing);
  });
}

/**
 * Clave para agrupar el mismo ingrediente escrito distinto en varias comidas
 * ("Huevo" y "Huevos" suman juntos).
 */
export function claveIngrediente(nombre: string): string {
  return palabras(nombre)
    .map((p) => {
      if (p.length <= 3) return p;
      // Se saca el plural y la vocal final, así singular y plural caen en la
      // misma raíz: huevo/huevos → huev, tomate/tomates → tomat, limón/limones → limon.
      return p.replace(/(es|s)$/, '').replace(/[aeo]$/, '');
    })
    .join(' ');
}

/** Básicos que se asumen en cualquier casa y no tiene sentido mandar a comprar. */
const BASICOS = ['agua', 'sal', 'pimienta', 'hielo'];

export function esBasico(nombre: string): boolean {
  const n = normalizar(nombre);
  return BASICOS.some((b) => n === b || n.startsWith(`${b} `));
}

/**
 * El producto de la despensa que corresponde a un ingrediente, si hay.
 *
 * Primero busca el mismo ingrediente (singular/plural, tildes); si no, uno que lo
 * contenga por palabras ("Pechuga de pollo" ↔ "Pollo"). Entre varios iguales,
 * gana el primero de la lista: quien llama la ordena (por ej. con stock primero).
 */
export function buscarEnDespensa<T extends { nombre: string }>(
  ingrediente: string,
  productos: T[],
): T | undefined {
  const clave = claveIngrediente(ingrediente);
  return (
    productos.find((p) => claveIngrediente(p.nombre) === clave) ??
    productos.find((p) => estaEnDespensa(ingrediente, [p.nombre]))
  );
}

/**
 * Pasa una cantidad del plan (g, ml, unidad…) a la unidad con la que está
 * cargado el producto en la despensa (kg, litro, docena…).
 *
 * Devuelve null cuando no hay forma honesta de convertir: 200 g de arroz contra
 * un stock en "paquetes" depende de cuánto trae el paquete, y una cucharada de
 * aceite contra una "botella" no tiene sentido descontarla. En esos casos no se
 * toca el stock: se le avisa a la persona para que lo revise.
 */
export function convertirAUnidadDeStock(
  cantidad: number,
  unidadPlan: string,
  unidadStock: string,
): number | null {
  if (unidadPlan === 'unidad') {
    if (unidadStock === 'unidad') return cantidad;
    if (unidadStock === 'docena') return cantidad / 12;
    return null;
  }
  if (unidadPlan === 'g') {
    if (unidadStock === 'g') return cantidad;
    if (unidadStock === 'kg') return cantidad / 1000;
    return null;
  }
  if (unidadPlan === 'ml') {
    if (unidadStock === 'ml') return cantidad;
    if (unidadStock === 'litro') return cantidad / 1000;
    return null;
  }
  return null;
}
