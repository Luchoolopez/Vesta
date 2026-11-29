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
