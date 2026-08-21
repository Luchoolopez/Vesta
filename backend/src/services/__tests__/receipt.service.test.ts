import { beforeEach, afterAll, describe, it, expect, vi } from 'vitest';
import { sequelize, Household, Location, PantryItem, Product } from '../../models/index.js';
import * as ai from '../ai.service.js';
import * as receipt from '../receipt.service.js';

let householdId: number;
let heladeraId: number;
let otrosId: number;
let lecheId: number;

/** Hace que la IA "lea" lo que le pasemos, sin pegarle a Gemini. */
function mockearLectura(productos: { nombre: string; cantidad: number; unidad: string }[]) {
  return vi.spyOn(ai, 'readReceipt').mockResolvedValue(productos);
}

beforeEach(async () => {
  await sequelize.sync({ force: true });
  vi.restoreAllMocks();

  const h = await Household.create({ nombre: 'Casa test' });
  householdId = h.id;

  heladeraId = (await Location.create({ householdId, nombre: 'Heladera', icono: 'fridge', orden: 0 })).id;
  otrosId = (await Location.create({ householdId, nombre: 'Otros', icono: 'other', orden: 1 })).id;

  // Producto que ya está en el catálogo Y en la despensa.
  const leche = await Product.create({
    householdId,
    locationId: heladeraId,
    nombre: 'Leche entera 1L',
    unidad: 'litro',
  });
  lecheId = leche.id;
  await PantryItem.create({ householdId, productId: lecheId, cantidad: 1, cantidadMinima: 2 });

  // Producto en el catálogo pero SIN stock en la despensa.
  await Product.create({
    householdId,
    locationId: heladeraId,
    nombre: 'Manteca',
    unidad: 'unidad',
  });
});

afterAll(async () => {
  await sequelize.close();
});

describe('receipt.scan — qué propone', () => {
  it('marca "reponer" lo que ya está en la despensa', async () => {
    mockearLectura([{ nombre: 'Leche entera 1L', cantidad: 2, unidad: 'litro' }]);

    const [item] = await receipt.scan(householdId, ['foto']);

    expect(item.accion).toBe('reponer');
    expect(item.productId).toBe(lecheId);
    expect(item.cantidadActual).toBe(1);
  });

  it('marca "agregar" lo que está en el catálogo pero no en la despensa', async () => {
    mockearLectura([{ nombre: 'Manteca', cantidad: 1, unidad: 'unidad' }]);

    const [item] = await receipt.scan(householdId, ['foto']);

    expect(item.accion).toBe('agregar');
    expect(item.productId).not.toBeNull();
    expect(item.cantidadActual).toBeNull();
  });

  it('marca "agregar" sin productId lo que no existe en ningún lado', async () => {
    mockearLectura([{ nombre: 'Yerba Playadito 1kg', cantidad: 1, unidad: 'kg' }]);

    const [item] = await receipt.scan(householdId, ['foto']);

    expect(item.accion).toBe('agregar');
    expect(item.productId).toBeNull();
  });

  it('matchea aunque el ticket escriba distinto (acentos, mayúsculas, espacios)', async () => {
    mockearLectura([{ nombre: 'LECHE  ENTERA  1L', cantidad: 1, unidad: 'l' }]);

    const [item] = await receipt.scan(householdId, ['foto']);

    expect(item.productId).toBe(lecheId);
    // Se muestra el nombre del catálogo, no el del ticket.
    expect(item.nombre).toBe('Leche entera 1L');
  });

  it('matchea aunque la IA agregue la marca en el medio', async () => {
    // Modelos mejores devuelven nombres más ricos: "Leche entera La Serenísima
    // 1L" contra el "Leche entera 1L" del catálogo.
    mockearLectura([{ nombre: 'Leche entera La Serenísima 1L', cantidad: 2, unidad: 'litro' }]);

    const [item] = await receipt.scan(householdId, ['foto']);

    expect(item.productId).toBe(lecheId);
    expect(item.accion).toBe('reponer');
  });

  it('elige el producto que comparte más palabras cuando hay varios candidatos', async () => {
    await Product.create({ householdId, locationId: heladeraId, nombre: 'Leche', unidad: 'litro' });
    mockearLectura([{ nombre: 'Leche entera 1L descremada', cantidad: 1, unidad: 'litro' }]);

    const [item] = await receipt.scan(householdId, ['foto']);

    // "Leche entera 1L" comparte 3 palabras; "Leche" solo 1.
    expect(item.productId).toBe(lecheId);
  });

  it('no confunde palabras cortas que son prefijo de otras', async () => {
    await Product.create({ householdId, locationId: otrosId, nombre: 'Sal', unidad: 'paquete' });
    mockearLectura([{ nombre: 'Salsa de tomate', cantidad: 1, unidad: 'unidad' }]);

    const [item] = await receipt.scan(householdId, ['foto']);

    expect(item.productId).toBeNull();
  });

  it('normaliza unidades raras que devuelve la IA', async () => {
    mockearLectura([{ nombre: 'Fideos guiseros', cantidad: 3, unidad: 'PAQUETES' }]);

    const [item] = await receipt.scan(householdId, ['foto']);

    expect(item.unidad).toBe('paquete');
  });

  it('devuelve lista vacía si la IA no pudo leer nada', async () => {
    mockearLectura([]);

    expect(await receipt.scan(householdId, ['foto'])).toEqual([]);
  });
});

describe('receipt.confirm — qué impacta', () => {
  it('le suma la cantidad a lo que ya estaba en la despensa', async () => {
    const resultado = await receipt.confirm(householdId, {
      items: [{ nombre: 'Leche entera 1L', cantidad: 2, unidad: 'litro', productId: lecheId }],
    });

    expect(resultado).toMatchObject({ repuestos: 1, agregados: 0, productosCreados: 0 });

    const item = await PantryItem.findOne({ where: { householdId, productId: lecheId } });
    expect(item?.cantidad).toBe(3); // 1 que había + 2 compradas
  });

  it('crea el producto y el ítem de despensa cuando es algo nuevo', async () => {
    const resultado = await receipt.confirm(householdId, {
      items: [{ nombre: 'Yerba Playadito 1kg', cantidad: 1, unidad: 'kg' }],
    });

    expect(resultado).toMatchObject({ repuestos: 0, agregados: 1, productosCreados: 1 });

    const producto = await Product.findOne({ where: { householdId, nombre: 'Yerba Playadito 1kg' } });
    expect(producto).not.toBeNull();
    // Sin ubicación elegida cae en "Otros".
    expect(producto?.locationId).toBe(otrosId);
    expect(await PantryItem.count({ where: { householdId, productId: producto!.id } })).toBe(1);
  });

  it('respeta la ubicación elegida para un producto nuevo', async () => {
    await receipt.confirm(householdId, {
      items: [{ nombre: 'Queso cremoso', cantidad: 1, unidad: 'unidad', locationId: heladeraId }],
    });

    const producto = await Product.findOne({ where: { householdId, nombre: 'Queso cremoso' } });
    expect(producto?.locationId).toBe(heladeraId);
  });

  it('no deja nada a medias si un ítem falla', async () => {
    const productosAntes = await Product.count({ where: { householdId } });

    await expect(
      receipt.confirm(householdId, {
        items: [
          { nombre: 'Queso cremoso', cantidad: 1, unidad: 'unidad' },
          // productId de otro hogar: tiene que abortar todo el recibo.
          { nombre: 'Fantasma', cantidad: 1, unidad: 'unidad', productId: 9999 },
        ],
      }),
    ).rejects.toThrow(/ya no existe/);

    expect(await Product.count({ where: { householdId } })).toBe(productosAntes);
  });
});
