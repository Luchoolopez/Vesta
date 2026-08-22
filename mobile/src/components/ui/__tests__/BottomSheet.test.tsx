import { act, render, screen, userEvent } from '@testing-library/react-native';
import { Keyboard, Platform, Text as RNText } from 'react-native';
import { BottomSheet } from '../BottomSheet';

const user = userEvent.setup();

// La hoja escucha los eventos "will" en iOS y los "did" en Android.
const EVENTO_MOSTRAR = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const EVENTO_OCULTAR = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

/**
 * `Keyboard.emit` no existe en el mock de React Native, así que se interceptan
 * las suscripciones y después se llama a mano al callback que corresponda.
 */
const oyentes = new Map<string, (e: unknown) => void>();

beforeEach(() => {
  oyentes.clear();
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((evento: string, cb: (e: unknown) => void) => {
    oyentes.set(evento, cb);
    return { remove: jest.fn() };
  }) as unknown as typeof Keyboard.addListener);
});

afterEach(() => {
  jest.restoreAllMocks();
});

// El `act` tiene que ser asíncrono: con React 19 el re-render por el cambio de
// estado no se termina de aplicar dentro de un `act` sincrónico.
async function abrirTeclado(altura = 320) {
  await act(async () => {
    oyentes.get(EVENTO_MOSTRAR)?.({ endCoordinates: { height: altura }, duration: 0 });
  });
}

async function cerrarTeclado() {
  await act(async () => {
    oyentes.get(EVENTO_OCULTAR)?.({ endCoordinates: { height: 0 }, duration: 0 });
  });
}

describe('BottomSheet', () => {
  it('no muestra nada cuando está cerrada', async () => {
    await render(
      <BottomSheet visible={false} onClose={jest.fn()} title="Corregir producto">
        <RNText>contenido</RNText>
      </BottomSheet>,
    );

    expect(screen.queryByText('contenido')).toBeNull();
  });

  it('muestra el título y el contenido cuando está abierta', async () => {
    await render(
      <BottomSheet visible onClose={jest.fn()} title="Corregir producto">
        <RNText>contenido</RNText>
      </BottomSheet>,
    );

    expect(screen.getByText('Corregir producto')).toBeTruthy();
    expect(screen.getByText('contenido')).toBeTruthy();
  });

  it('avisa al tocar el fondo atenuado', async () => {
    const onClose = jest.fn();
    await render(
      <BottomSheet visible onClose={onClose}>
        <RNText>contenido</RNText>
      </BottomSheet>,
    );

    await user.press(screen.getByLabelText('Cerrar'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('se achica cuando sube el teclado, para no quedar tapada', async () => {
    await render(
      <BottomSheet visible onClose={jest.fn()}>
        <RNText>contenido</RNText>
      </BottomSheet>,
    );

    const alturaSinTeclado = alturaMaximaDeLaHoja();
    await abrirTeclado(320);
    const alturaConTeclado = alturaMaximaDeLaHoja();

    expect(alturaConTeclado).toBeLessThan(alturaSinTeclado);
    // Se descuenta exactamente lo que ocupa el teclado.
    expect(alturaSinTeclado - alturaConTeclado).toBeCloseTo(320 * 0.85, 1);
  });

  it('recupera su alto cuando el teclado se cierra', async () => {
    await render(
      <BottomSheet visible onClose={jest.fn()}>
        <RNText>contenido</RNText>
      </BottomSheet>,
    );

    const original = alturaMaximaDeLaHoja();
    await abrirTeclado(320);
    await cerrarTeclado();

    expect(alturaMaximaDeLaHoja()).toBe(original);
  });
});

/**
 * `maxHeight` de la hoja. Es lo que se recalcula según el teclado; el
 * desplazamiento en sí es una animación y no se puede leer desde acá.
 */
function alturaMaximaDeLaHoja(): number {
  const estilos = [screen.getByTestId('bottom-sheet').props.style]
    .flat(3)
    .filter(Boolean) as Record<string, number>[];
  const conAltura = estilos.find((e) => typeof e?.maxHeight === 'number');

  if (!conAltura) throw new Error('no se encontró el maxHeight de la hoja');
  return conAltura.maxHeight;
}
