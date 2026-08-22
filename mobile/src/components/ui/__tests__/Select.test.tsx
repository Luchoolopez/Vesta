import { render, screen, userEvent } from '@testing-library/react-native';
import { Select } from '../Select';

const opciones = [
  { value: 1, label: 'Heladera' },
  { value: 2, label: 'Freezer' },
  { value: 3, label: 'Almacén' },
];

/**
 * Se usa `userEvent` y no `fireEvent`: `fireEvent.press` no llega al `onPress`
 * de un `Pressable` (React Native lo maneja con eventos de responder, no con
 * una prop en el nodo host), así que los toques se perdían en silencio.
 */
const user = userEvent.setup();

/** El campo es el primer botón; las opciones vienen después. */
const abrir = () =>
  user.press(screen.getAllByRole('button', { includeHiddenElements: true })[0]);

const elegir = (nombre: string) =>
  user.press(screen.getByRole('button', { name: nombre, includeHiddenElements: true }));

/**
 * "Almacén" solo existe dentro de la lista, así que sirve de sonda: cerrada, la
 * lista tiene opacidad 0 y queda fuera del alcance del lector de pantalla.
 */
const listaVisible = () =>
  screen.queryByText('Almacén', { includeHiddenElements: false }) !== null;

describe('Select', () => {
  it('muestra el placeholder cuando no hay nada elegido', async () => {
    await render(
      <Select
        label="Ubicación"
        value={null}
        options={opciones}
        onChange={jest.fn()}
        placeholder="Elegir ubicación…"
      />,
    );

    expect(screen.getByText('Elegir ubicación…')).toBeTruthy();
  });

  it('muestra la opción elegida en vez del placeholder', async () => {
    await render(
      <Select
        label="Ubicación"
        value={2}
        options={opciones}
        onChange={jest.fn()}
        placeholder="Elegir ubicación…"
      />,
    );

    expect(screen.queryByText('Elegir ubicación…')).toBeNull();
    expect(screen.getAllByText('Freezer').length).toBeGreaterThan(0);
  });

  it('arranca con la lista cerrada', async () => {
    await render(<Select label="Ubicación" value={null} options={opciones} onChange={jest.fn()} />);

    expect(listaVisible()).toBe(false);
  });

  it('al tocar el campo despliega la lista', async () => {
    await render(<Select label="Ubicación" value={null} options={opciones} onChange={jest.fn()} />);

    await abrir();

    expect(listaVisible()).toBe(true);
  });

  it('avisa qué opción se eligió', async () => {
    const onChange = jest.fn();
    await render(<Select label="Ubicación" value={null} options={opciones} onChange={onChange} />);

    await abrir();
    await elegir('Almacén');

    expect(onChange).toHaveBeenCalledWith(3);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('vuelve a cerrarse después de elegir', async () => {
    await render(<Select label="Ubicación" value={null} options={opciones} onChange={jest.fn()} />);

    await abrir();
    await elegir('Heladera');

    expect(listaVisible()).toBe(false);
  });

  it('volver a tocar el campo la cierra sin elegir nada', async () => {
    const onChange = jest.fn();
    await render(<Select label="Ubicación" value={null} options={opciones} onChange={onChange} />);

    await abrir();
    await abrir();

    expect(listaVisible()).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('marca cuál es la opción activa para el lector de pantalla', async () => {
    await render(<Select label="Ubicación" value={2} options={opciones} onChange={jest.fn()} />);

    const elegidas = screen
      .getAllByRole('button', { includeHiddenElements: true })
      .filter((b) => b.props.accessibilityState?.selected === true);

    expect(elegidas).toHaveLength(1);
  });

  it('sin opciones no rompe', async () => {
    await render(<Select label="Ubicación" value={null} options={[]} onChange={jest.fn()} />);

    await abrir();

    expect(screen.getByText('Elegir…')).toBeTruthy();
  });
});
