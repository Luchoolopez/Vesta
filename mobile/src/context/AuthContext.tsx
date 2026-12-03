import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as authApi from '@/api/auth.api';
import type { User } from '@/api/auth.api';
import { setSessionExpiredHandler, tokenStore } from '@/api/client';

interface AuthContextValue {
  user: User | null;
  /** true mientras se restaura la sesión guardada al abrir la app. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (nombre: string, email: string, password: string) => Promise<void>;
  /** Entra (o crea la cuenta) con el ID token de Google. */
  signInWithGoogle: (idToken: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Guarda los datos personales y actualiza la sesión en memoria. */
  updateProfile: (input: authApi.UpdateMeInput) => Promise<void>;
  /** Borra la cuenta y cierra la sesión. */
  deleteAccount: (confirmacion: authApi.ConfirmacionBorrado) => Promise<authApi.ResultadoBorrado>;
  /**
   * true justo después de crear la cuenta: el navegador raíz lo usa para abrir
   * el cuestionario de dieta en vez de la despensa. Se apaga al consumirlo.
   */
  recienRegistrado: boolean;
  consumirRecienRegistrado: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [recienRegistrado, setRecienRegistrado] = useState(false);
  const queryClient = useQueryClient();

  const clearSession = useCallback(async () => {
    await tokenStore.clear();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  // Restaura la sesión guardada al abrir la app.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const tokens = await tokenStore.load();
        if (!tokens) return;
        // Valida el token contra el backend y trae el usuario actual.
        const current = await authApi.me();
        if (!cancelled) setUser(current);
      } catch {
        if (!cancelled) await clearSession();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Si el cliente HTTP no puede refrescar, cerramos sesión.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      void clearSession();
    });
  }, [clearSession]);

  const persist = useCallback(async (res: authApi.AuthResponse) => {
    await tokenStore.save({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    setUser(res.user);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      await persist(await authApi.login(email, password));
    },
    [persist],
  );

  const signUp = useCallback(
    async (nombre: string, email: string, password: string) => {
      const res = await authApi.register(nombre, email, password);
      // Antes de `persist`: cuando el navegador vea al usuario, el flag ya tiene
      // que estar prendido. Si el registro falla, nunca se prende.
      setRecienRegistrado(true);
      await persist(res);
    },
    [persist],
  );

  const signInWithGoogle = useCallback(
    async (idToken: string) => {
      const res = await authApi.loginWithGoogle(idToken);
      // Si la cuenta se creó recién, se ofrece el cuestionario de dieta igual
      // que después del registro (ver signUp).
      if (res.nuevo) setRecienRegistrado(true);
      await persist(res);
    },
    [persist],
  );

  const updateProfile = useCallback(async (input: authApi.UpdateMeInput) => {
    setUser(await authApi.updateMe(input));
  }, []);

  const deleteAccount = useCallback(
    async (confirmacion: authApi.ConfirmacionBorrado) => {
      const resultado = await authApi.deleteAccount(confirmacion);
      // La cuenta ya no existe: la sesión guardada no sirve para nada.
      await clearSession();
      return resultado;
    },
    [clearSession],
  );

  const consumirRecienRegistrado = useCallback(() => setRecienRegistrado(false), []);

  const signOut = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      updateProfile,
      deleteAccount,
      recienRegistrado,
      consumirRecienRegistrado,
    }),
    [
      user,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      updateProfile,
      deleteAccount,
      recienRegistrado,
      consumirRecienRegistrado,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
