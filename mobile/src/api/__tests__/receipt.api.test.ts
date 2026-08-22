import { confirmReceipt, scanReceipt } from '../receipt.api';
import { api } from '../client';
import type { ItemDetectado } from '../receipt.api';

jest.mock('../client', () => ({ api: jest.fn(async () => ({ items: [] })) }));

const apiMock = api as jest.MockedFunction<typeof api>;

const base: ItemDetectado = {
  nombre: 'Leche entera 1L',
  cantidad: 2,
  unidad: 'litro',
  productId: 7,
  locationId: 3,
  accion: 'reponer',
  cantidadActual: 1,
};

beforeEach(() => {
  apiMock.mockClear();
});

describe('scanReceipt', () => {
  it('manda las fotos al endpoint de la IA', async () => {
    await scanReceipt(['data:image/jpeg;base64,AAAA']);

    expect(apiMock).toHaveBeenCalledWith('/receipts/scan', {
      method: 'POST',
      body: { imagenes: ['data:image/jpeg;base64,AAAA'] },
    });
  });
});

describe('confirmReceipt', () => {
  it('manda solo los campos que el backend necesita', async () => {
    await confirmReceipt([{ ...base, fechaVencimiento: '2026-09-15' }]);

    const [, opciones] = apiMock.mock.calls[0];
    expect(opciones?.body).toEqual({
      items: [
        {
          nombre: 'Leche entera 1L',
          cantidad: 2,
          unidad: 'litro',
          productId: 7,
          locationId: 3,
          fechaVencimiento: '2026-09-15',
        },
      ],
    });
  });

  it('no manda los campos que son solo para mostrar', async () => {
    // `accion` y `cantidadActual` los calcula el backend: mandarlos de vuelta
    // sería darle a la app la última palabra sobre algo que no le corresponde.
    await confirmReceipt([base]);

    const [, opciones] = apiMock.mock.calls[0];
    const item = (opciones?.body as { items: Record<string, unknown>[] }).items[0];

    expect(item).not.toHaveProperty('accion');
    expect(item).not.toHaveProperty('cantidadActual');
  });

  it('sin fecha manda null, no undefined', async () => {
    // `undefined` desaparece al serializar a JSON y el backend nunca se entera
    // de que se quiso dejar el producto sin vencimiento.
    await confirmReceipt([base]);

    const [, opciones] = apiMock.mock.calls[0];
    const item = (opciones?.body as { items: Record<string, unknown>[] }).items[0];

    expect(item.fechaVencimiento).toBeNull();
  });

  it('manda todos los productos de la lista', async () => {
    await confirmReceipt([base, { ...base, nombre: 'Pan', productId: null, locationId: null }]);

    const [, opciones] = apiMock.mock.calls[0];
    expect((opciones?.body as { items: unknown[] }).items).toHaveLength(2);
  });
});
