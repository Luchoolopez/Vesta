import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Marcador de `eas.json`: si llegó hasta acá, el perfil de build nunca se
 * completó con el dominio real.
 */
const PLACEHOLDER = 'CAMBIAR-POR-TU-DOMINIO';

/**
 * URL del backend.
 *
 * `EXPO_PUBLIC_API_URL` **no se lee en runtime**: Metro la reemplaza por su
 * valor literal al compilar, así que lo que se publica en la tienda es la URL
 * que estaba definida en el momento del build (ver `env` por perfil en
 * `eas.json`). En el celular del usuario no hay ningún `.env` que ajustar.
 *
 * Por eso las validaciones de abajo revientan en vez de degradar: un build de
 * producción mal configurado no se puede arreglar sin volver a publicar, y el
 * síntoma sería "todas las requests fallan" en el teléfono de cada usuario, que
 * es carísimo de diagnosticar. Es preferible que falle al arrancar, mientras lo
 * probás vos.
 */
function resolveBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL;

  if (__DEV__) {
    // En desarrollo la URL sale de docker-compose (HOST_LAN_IP). Si falta,
    // localhost sirve para la vista web del navegador.
    return url && !url.includes(PLACEHOLDER) ? url : 'http://localhost:3000/api';
  }

  if (!url || url.includes(PLACEHOLDER)) {
    throw new Error(
      'EXPO_PUBLIC_API_URL no está definida en este build. Completá el `env` del ' +
        'perfil correspondiente en eas.json con la URL real del backend.',
    );
  }

  // Android bloquea el tráfico sin cifrar desde API 28: con http:// las
  // requests fallan con un error de red genérico que parece un bug de la app.
  if (!url.startsWith('https://')) {
    throw new Error(
      `EXPO_PUBLIC_API_URL debe ser https:// en producción (recibido: ${url}). ` +
        'Android bloquea el tráfico sin cifrar.',
    );
  }

  return url;
}

const BASE_URL = resolveBaseUrl();

const ACCESS_KEY = 'vesta.accessToken';
const REFRESH_KEY = 'vesta.refreshToken';

/**
 * Almacenamiento de tokens.
 *
 * En nativo usa expo-secure-store (Keychain/Keystore), que es lo que usa la app
 * de verdad. En web SecureStore no existe y cae a `localStorage`, que **es
 * legible por cualquier script de la página**: si alguna vez hubiera un XSS, se
 * lleva la sesión entera. Por eso el target web es solo la vista de desarrollo
 * que usamos para revisar pantallas rápido, no un canal de producción. Si
 * alguna vez publicamos la versión web, los tokens tienen que pasar a cookies
 * `httpOnly` emitidas por el backend.
 */
const storage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export const tokenStore = {
  async load(): Promise<Tokens | null> {
    const [accessToken, refreshToken] = await Promise.all([
      storage.get(ACCESS_KEY),
      storage.get(REFRESH_KEY),
    ]);
    if (!accessToken || !refreshToken) return null;
    return { accessToken, refreshToken };
  },
  async save(tokens: Tokens): Promise<void> {
    await Promise.all([
      storage.set(ACCESS_KEY, tokens.accessToken),
      storage.set(REFRESH_KEY, tokens.refreshToken),
    ]);
  },
  async clear(): Promise<void> {
    await Promise.all([storage.remove(ACCESS_KEY), storage.remove(REFRESH_KEY)]);
  },
};

/** Error de API con el mensaje que manda el backend. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Se dispara cuando la sesión ya no sirve: el AuthContext la escucha para desloguear. */
type SessionExpiredHandler = () => void;
let onSessionExpired: SessionExpiredHandler = () => {};
export function setSessionExpiredHandler(fn: SessionExpiredHandler): void {
  onSessionExpired = fn;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Rutas públicas (login/register/refresh) no mandan Authorization. */
  auth?: boolean;
}

async function rawRequest<T>(path: string, opts: RequestOptions, accessToken?: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: opts.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? 'Error de conexión', data?.details);
  }
  return data as T;
}

/** Evita disparar varios refresh en paralelo si caducan varias requests juntas. */
let refreshPromise: Promise<Tokens> | null = null;

async function refreshTokens(): Promise<Tokens> {
  refreshPromise ??= (async () => {
    const current = await tokenStore.load();
    if (!current) throw new ApiError(401, 'Sesión no iniciada');
    const tokens = await rawRequest<Tokens>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken: current.refreshToken },
    });
    await tokenStore.save(tokens);
    return tokens;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

/**
 * Cliente HTTP de Vesta.
 * Agrega el JWT, y ante un 401 intenta refrescar una vez y reintenta la request.
 * Si el refresh falla, limpia la sesión y avisa al AuthContext.
 */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const needsAuth = opts.auth !== false;
  if (!needsAuth) return rawRequest<T>(path, opts);

  const tokens = await tokenStore.load();
  if (!tokens) throw new ApiError(401, 'Sesión no iniciada');

  try {
    return await rawRequest<T>(path, opts, tokens.accessToken);
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401) throw err;

    try {
      const fresh = await refreshTokens();
      return await rawRequest<T>(path, opts, fresh.accessToken);
    } catch {
      await tokenStore.clear();
      onSessionExpired();
      throw new ApiError(401, 'Tu sesión expiró, iniciá sesión de nuevo');
    }
  }
}
