// Los matchers de @testing-library/react-native v13+ ya vienen incluidos.

/**
 * `expo-secure-store` toca el Keychain nativo, que en los tests no existe.
 * Se reemplaza por un almacén en memoria para que el cliente HTTP funcione.
 */
jest.mock('expo-secure-store', () => {
  const almacen = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (k: string) => almacen.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => void almacen.set(k, v)),
    deleteItemAsync: jest.fn(async (k: string) => void almacen.delete(k)),
  };
});

// expo-router necesita el contexto del navegador; los tests de componentes no
// navegan, así que alcanza con espías.
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
  useFocusEffect: jest.fn(),
  useSegments: jest.fn(() => []),
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() })),
}));

// Silencia el aviso de `useNativeDriver` en el entorno de test (no hay UI real).
jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper', () => ({}), { virtual: true });

/**
 * `lucide-react-native` se publica como `.mjs` y jest no transpila esa
 * extensión, así que romper el import es cuestión de tiempo. En los tests los
 * íconos no aportan nada: se reemplazan por una vista con el nombre del ícono,
 * que además sirve para afirmar cuál se está mostrando.
 */
jest.mock('lucide-react-native', () => {
  const { View } = require('react-native');
  const React = require('react');
  return new Proxy(
    {},
    {
      get: (_target, nombre: string) => {
        if (nombre === '__esModule') return true;
        const Icono = (props: Record<string, unknown>) =>
          React.createElement(View, { ...props, testID: `icono-${nombre}` });
        Icono.displayName = String(nombre);
        return Icono;
      },
    },
  );
});
